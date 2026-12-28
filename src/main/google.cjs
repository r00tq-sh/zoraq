/**
 * Google Workspace para Zoraq.
 * - OAuth 2.0 para apps de escritorio: servidor loopback temporal + PKCE (S256).
 * - Los tokens (access y refresh) se guardan cifrados solo con safeStorage.
 * - Los permisos se piden de forma incremental según los interruptores activos.
 * - Herramientas de Calendar, Gmail, Tasks, Drive/Docs/Sheets y Contacts.
 */

const { app, safeStorage, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const crypto = require("node:crypto");

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const API = "https://www.googleapis.com";
const GMAIL_API = "https://gmail.googleapis.com";
const TASKS_API = "https://tasks.googleapis.com";
const PEOPLE_API = "https://people.googleapis.com";
const BASE_SCOPES = ["openid", "email"];

// Permisos por interruptor. Solo se piden los de los interruptores activos.
const SCOPES = {
  calendarRead: ["https://www.googleapis.com/auth/calendar.readonly"],
  calendarWrite: ["https://www.googleapis.com/auth/calendar.events"],
  mailRead: ["https://www.googleapis.com/auth/gmail.readonly"],
  mailWrite: ["https://www.googleapis.com/auth/gmail.compose", "https://www.googleapis.com/auth/gmail.send"],
  tasks: ["https://www.googleapis.com/auth/tasks"],
  drive: ["https://www.googleapis.com/auth/drive.readonly"],
  docs: ["https://www.googleapis.com/auth/drive.file"],
  contacts: ["https://www.googleapis.com/auth/contacts.readonly"],
};

const PERMISSION_LABELS = {
  calendarRead: "Leer calendario",
  calendarWrite: "Crear y editar eventos",
  mailRead: "Leer correos",
  mailWrite: "Redactar borradores y enviar correos",
  tasks: "Google Tasks",
  drive: "Google Drive",
  docs: "Crear notas en Google Docs",
  contacts: "Buscar contactos",
};

const ACTION_PERMISSION = {
  calendar_list_events: "calendarRead",
  calendar_create_event: "calendarWrite",
  calendar_update_event: "calendarWrite",
  calendar_delete_event: "calendarWrite",
  gmail_search_emails: "mailRead",
  gmail_read_email: "mailRead",
  gmail_create_draft: "mailWrite",
  gmail_send_email: "mailWrite",
  tasks_list: "tasks",
  tasks_create: "tasks",
  tasks_complete: "tasks",
  drive_search_files: "drive",
  drive_read_file: "drive",
  docs_create_note: "docs",
  contacts_search: "contacts",
};

const SCOPE_LABELS = {
  "https://www.googleapis.com/auth/calendar.readonly": "Calendario (leer)",
  "https://www.googleapis.com/auth/calendar.events": "Calendario (editar)",
  "https://www.googleapis.com/auth/gmail.readonly": "Gmail (leer)",
  "https://www.googleapis.com/auth/gmail.compose": "Gmail (borradores)",
  "https://www.googleapis.com/auth/gmail.send": "Gmail (enviar)",
  "https://www.googleapis.com/auth/tasks": "Tasks",
  "https://www.googleapis.com/auth/drive.readonly": "Drive (leer)",
  "https://www.googleapis.com/auth/drive.file": "Docs (notas)",
  "https://www.googleapis.com/auth/contacts.readonly": "Contactos",
};

const NO_CONNECTION =
  "Google no está conectado. Conéctalo en Ajustes → Integraciones → Google.";

/* ---------------- Almacén local (tokens cifrados con safeStorage) ---------------- */

function storeFile() {
  return path.join(app.getPath("userData"), "google.json");
}

function cleanText(value, max = 400) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function emptyStore() {
  return { version: 1, clientId: "", clientSecret: "", tokens: null, email: "", connectedAt: 0 };
}

let cache = null;

function loadStore() {
  if (cache) return cache;
  const base = emptyStore();
  let raw = null;
  try {
    raw = JSON.parse(fs.readFileSync(storeFile(), "utf8"));
  } catch {
    raw = null;
  }
  if (raw && typeof raw === "object") {
    base.clientId = cleanText(raw.clientId, 300);
    base.clientSecret = typeof raw.clientSecret === "string" ? raw.clientSecret : "";
    base.email = cleanText(raw.email, 300);
    base.connectedAt = Number(raw.connectedAt) || 0;
    if (raw.tokens && typeof raw.tokens === "object") {
      base.tokens = {
        access: typeof raw.tokens.access === "string" ? raw.tokens.access : "",
        refresh: typeof raw.tokens.refresh === "string" ? raw.tokens.refresh : "",
        expiresAt: Number(raw.tokens.expiresAt) || 0,
        scopes: Array.isArray(raw.tokens.scopes)
          ? raw.tokens.scopes.filter((s) => typeof s === "string").slice(0, 60)
          : [],
      };
    }
  }
  cache = base;
  return cache;
}

function saveStore() {
  const store = loadStore();
  const file = storeFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* Windows no usa permisos POSIX */
  }
}

function encryptionAvailable() {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
}

function encryptText(value) {
  if (!value) return "";
  if (!encryptionAvailable()) return "";
  try {
    return safeStorage.encryptString(String(value)).toString("base64");
  } catch {
    return "";
  }
}

function decryptText(value) {
  if (!value || !encryptionAvailable()) return "";
  try {
    return safeStorage.decryptString(Buffer.from(String(value), "base64"));
  } catch {
    return "";
  }
}

/* ---------------- Credenciales del cliente OAuth ---------------- */

function cleanClientId(value) {
  const id = String(value || "").trim();
  if (!id) return "";
  if (id.length > 300 || !/^[A-Za-z0-9._-]+$/.test(id)) {
    throw new Error("El Client ID no parece válido.");
  }
  return id;
}

function parseCredentials(input) {
  let raw = input;
  if (typeof input === "string") {
    try {
      raw = JSON.parse(input);
    } catch {
      throw new Error("El archivo credentials.json no es un JSON válido.");
    }
  }
  if (!raw || typeof raw !== "object") throw new Error("El archivo credentials.json no es válido.");
  const obj = raw.installed || raw.web || raw;
  const clientId = cleanClientId(obj.client_id ?? obj.clientId ?? "");
  if (!clientId) throw new Error("El archivo no tiene client_id.");
  const secret = typeof (obj.client_secret ?? obj.clientSecret) === "string"
    ? String(obj.client_secret ?? obj.clientSecret).trim()
    : "";
  return { clientId, clientSecret: secret };
}

function saveSecret(store, secret) {
  if (!secret) return;
  if (!encryptionAvailable()) {
    throw new Error("No se pudo cifrar el Client Secret: el almacén seguro del sistema no está disponible.");
  }
  const enc = encryptText(secret);
  if (!enc) throw new Error("No se pudo cifrar el Client Secret.");
  store.clientSecret = enc;
}

function configure(input = {}) {
  const store = loadStore();
  let changed = false;
  const hasJson = Object.prototype.hasOwnProperty.call(input, "credentialsJson") && input.credentialsJson;
  if (hasJson) {
    const creds = parseCredentials(input.credentialsJson);
    if (creds.clientId !== store.clientId) {
      store.clientId = creds.clientId;
      store.clientSecret = "";
      store.tokens = null;
      store.email = "";
      store.connectedAt = 0;
    }
    if (creds.clientSecret) saveSecret(store, creds.clientSecret);
    changed = true;
  } else {
    if (typeof input.clientId === "string" && input.clientId.trim()) {
      const id = cleanClientId(input.clientId);
      if (id !== store.clientId) {
        store.clientId = id;
        store.clientSecret = "";
        store.tokens = null;
        store.email = "";
        store.connectedAt = 0;
      }
      changed = true;
    }
    if (typeof input.clientSecret === "string" && input.clientSecret.trim()) {
      saveSecret(store, input.clientSecret.trim());
      changed = true;
    }
  }
  if (changed) saveStore();
  return { ok: true, clientId: store.clientId, hasSecret: !!store.clientSecret };
}

function importCredentials(input) {
  return configure({ credentialsJson: input });
}

/* ---------------- Permisos incrementales ---------------- */

function scopesFor(enabled = {}) {
  const list = [...BASE_SCOPES];
  for (const key of Object.keys(SCOPES)) {
    if (!enabled || !enabled[key]) continue;
    for (const scope of SCOPES[key]) {
      if (!list.includes(scope)) list.push(scope);
    }
  }
  return list;
}

function hasAnyGoogleSwitch(enabled = {}) {
  return Object.keys(SCOPES).some((key) => !!(enabled && enabled[key]));
}

function scopeLabel(scope) {
  return SCOPE_LABELS[scope] || scope;
}

function hasTokens(store) {
  return !!(store.tokens && (store.tokens.refresh || store.tokens.access));
}

function status(enabled = {}) {
  const store = loadStore();
  const connected = hasTokens(store);
  const scopes = connected ? store.tokens.scopes || [] : [];
  const missing = connected && enabled
    ? scopesFor(enabled).filter((s) => !BASE_SCOPES.includes(s) && !scopes.includes(s))
    : [];
  return {
    ok: true,
    connected,
    email: connected ? store.email : "",
    clientId: store.clientId,
    hasSecret: !!store.clientSecret,
    scopes,
    missing: missing.map(scopeLabel),
    canEncrypt: encryptionAvailable(),
  };
}

/* ---------------- OAuth 2.0: loopback + PKCE ---------------- */

let authFlow = null; // { server, timer, reject }

function pageHtml(title, text) {
  return (
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<title>Zoraq</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;` +
    "background:#0f1014;color:#e9e9f0;font-family:system-ui,-apple-system,Segoe UI,sans-serif}" +
    "main{max-width:420px;padding:32px;text-align:center}h1{font-size:20px;margin:0 0 12px}p{margin:0;color:#a6a6b5;line-height:1.5}" +
    "</style></head><body><main><h1>" +
    title +
    "</h1><p>" +
    text +
    "</p></main></body></html>"
  );
}

function oauthError(data = {}) {
  const code = String(data.error || "");
  if (code === "invalid_grant") return "La autorización de Google caducó o se revocó. Vuelve a conectar.";
  if (code === "invalid_client") return "El Client ID o el Client Secret no son válidos. Revisa las credenciales en Ajustes.";
  if (code === "redirect_uri_mismatch") {
    return "El cliente OAuth debe ser de tipo «Aplicación de escritorio» (Desktop app).";
  }
  if (code === "access_denied") return "Cancelaste el permiso de Google.";
  const detail = data.error_description || code || "Google no devolvió acceso.";
  return String(detail).slice(0, 200);
}

function stop() {
  if (!authFlow) return;
  const flow = authFlow;
  authFlow = null;
  clearTimeout(flow.timer);
  try {
    flow.server.close();
  } catch {
    /* ya cerrado */
  }
  flow.reject(new Error("Conexión con Google cancelada."));
}

function waitForCode(store, scopes) {
  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(24).toString("base64url");
  let redirectUri = "";

  const codePromise = new Promise((resolve, reject) => {
    let settled = false;
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (url.pathname !== "/" && url.pathname !== "/oauth2callback") {
        res.writeHead(404);
        res.end();
        return;
      }
      const finish = (title, text, code = 200) => {
        res.writeHead(code, { "content-type": "text/html; charset=utf-8" });
        res.end(pageHtml(title, text));
      };
      if (url.searchParams.get("error")) {
        finish("No se pudo conectar con Google", "Vuelve a Zoraq e inténtalo otra vez.");
        fail(new Error(oauthError({ error: url.searchParams.get("error") })));
        return;
      }
      const code = url.searchParams.get("code");
      if (!code) {
        finish("Esperando a Google…", "Esta página solo sirve para volver a Zoraq.");
        return;
      }
      if (url.searchParams.get("state") !== state) {
        finish("Enlace no válido", "Vuelve a Zoraq e inténtalo de nuevo.", 400);
        fail(new Error("La verificación de seguridad de Google no coincide."));
        return;
      }
      finish("Zoraq conectado con Google", "Ya puedes cerrar esta pestaña y volver a Zoraq.");
      succeed(code);
    });

    const cleanup = () => {
      clearTimeout(timer);
      if (authFlow && authFlow.server === server) authFlow = null;
      try {
        server.close();
      } catch {
        /* ya cerrado */
      }
    };
    const succeed = (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(code);
    };
    const fail = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const timer = setTimeout(
      () => fail(new Error("La conexión con Google tardó demasiado. Inténtalo de nuevo.")),
      180000,
    );
    authFlow = { server, timer, reject: fail };
    server.on("error", (error) => fail(new Error(`No se pudo abrir el servidor local: ${error.message}`)));
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
      const params = new URLSearchParams({
        client_id: store.clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: scopes.join(" "),
        code_challenge: challenge,
        code_challenge_method: "S256",
        state,
        access_type: "offline",
        include_granted_scopes: "true",
        prompt: "consent",
      });
      if (store.email) params.set("login_hint", store.email);
      shell
        .openExternal(`${AUTH_URL}?${params.toString()}`)
        .catch(() => fail(new Error("No se pudo abrir el navegador para conectar con Google.")));
    });
  });

  return { codePromise, verifier, redirectUri: () => redirectUri };
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(options.timeout || 20000) });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { res, data };
}

async function connect(enabled = {}) {
  try {
    if (!encryptionAvailable()) {
      return {
        ok: false,
        error: "El almacén seguro del sistema (safeStorage) no está disponible. No se pueden guardar los tokens de Google.",
      };
    }
    const store = loadStore();
    if (!store.clientId) {
      return {
        ok: false,
        error: "Falta el Client ID de Google. Escríbelo en Ajustes → Integraciones → Google o importa credentials.json.",
      };
    }
    if (!hasAnyGoogleSwitch(enabled)) {
      return { ok: false, error: "Activa al menos un interruptor de Google antes de conectar." };
    }
    const scopes = scopesFor(enabled);
    stop();
    const flow = waitForCode(store, scopes);
    let code;
    try {
      code = await flow.codePromise;
    } catch (error) {
      return { ok: false, error: error?.message || "No se pudo conectar con Google." };
    }

    const clientSecret = decryptText(store.clientSecret);
    const body = new URLSearchParams({
      code,
      client_id: store.clientId,
      redirect_uri: flow.redirectUri(),
      grant_type: "authorization_code",
      code_verifier: flow.verifier,
    });
    if (clientSecret) body.set("client_secret", clientSecret);
    const { res, data } = await fetchJson(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok || !data.access_token) {
      return { ok: false, error: oauthError(data) };
    }
    const accessEnc = encryptText(data.access_token);
    const refreshEnc = data.refresh_token
      ? encryptText(data.refresh_token)
      : store.tokens?.refresh || "";
    if (!accessEnc || !refreshEnc) {
      return {
        ok: false,
        error: "Google no devolvió un permiso permanente o no se pudo cifrar. Revoca el acceso de Zoraq en tu cuenta de Google e inténtalo otra vez.",
      };
    }

    let email = store.email || "";
    try {
      const info = await fetchJson(USERINFO_URL, {
        headers: { authorization: `Bearer ${data.access_token}` },
        timeout: 10000,
      });
      if (info.res.ok && info.data?.email) email = String(info.data.email);
    } catch {
      /* el correo es solo informativo */
    }

    const granted = String(data.scope || scopes.join(" "))
      .split(/\s+/)
      .filter(Boolean);
    store.tokens = {
      access: accessEnc,
      refresh: refreshEnc,
      expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      scopes: granted,
    };
    store.email = email;
    store.connectedAt = Date.now();
    saveStore();
    return { ok: true, ...status(enabled) };
  } catch (error) {
    return { ok: false, error: error?.message || "No se pudo conectar con Google." };
  }
}

async function disconnect() {
  stop();
  const store = loadStore();
  if (store.tokens) {
    const token = decryptText(store.tokens.refresh) || decryptText(store.tokens.access);
    if (token) {
      try {
        await fetch(REVOKE_URL, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token }).toString(),
          signal: AbortSignal.timeout(10000),
        });
      } catch {
        /* sin red: se borran igualmente los tokens locales */
      }
    }
  }
  store.tokens = null;
  store.email = "";
  store.connectedAt = 0;
  saveStore();
  return { ok: true, ...status() };
}

/* ---------------- Tokens de acceso ---------------- */

let refreshPromise = null;

async function freshAccessToken() {
  const store = loadStore();
  const tokens = store.tokens;
  if (!tokens) throw new Error(NO_CONNECTION);
  const access = decryptText(tokens.access);
  if (access && tokens.expiresAt > Date.now() + 60000) return access;
  const refresh = decryptText(tokens.refresh);
  if (!refresh) {
    if (access) return access;
    throw new Error(NO_CONNECTION);
  }
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const clientSecret = decryptText(store.clientSecret);
    const body = new URLSearchParams({
      client_id: store.clientId,
      refresh_token: refresh,
      grant_type: "refresh_token",
    });
    if (clientSecret) body.set("client_secret", clientSecret);
    const { res, data } = await fetchJson(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok || !data.access_token) {
      if (data.error === "invalid_grant") {
        store.tokens = null;
        store.email = "";
        store.connectedAt = 0;
        saveStore();
        throw new Error("La sesión de Google caducó o se revocó. Vuelve a conectar en Ajustes → Integraciones → Google.");
      }
      throw new Error(oauthError(data));
    }
    const accessEnc = encryptText(data.access_token);
    if (!accessEnc) throw new Error("No se pudo cifrar el token de Google.");
    store.tokens = {
      access: accessEnc,
      refresh: data.refresh_token ? encryptText(data.refresh_token) : tokens.refresh,
      expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      scopes: tokens.scopes,
    };
    saveStore();
    return data.access_token;
  })();
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

async function apiFetch(url, options = {}) {
  const method = options.method || "GET";
  const send = async (token) =>
    fetch(url, {
      method,
      headers: { ...(options.headers || {}), authorization: `Bearer ${token}` },
      body: options.body,
      signal: AbortSignal.timeout(options.timeout || 25000),
    });
  let token = await freshAccessToken();
  let res = await send(token);
  if (res.status === 401) {
    const store = loadStore();
    if (store.tokens) {
      store.tokens.expiresAt = 0;
      saveStore();
    }
    token = await freshAccessToken();
    res = await send(token);
  }
  if (!res.ok) {
    let detail = "";
    try {
      const data = await res.json();
      detail = data?.error?.message || data?.error_description || data?.error || "";
    } catch {
      try {
        detail = await res.text();
      } catch {
        detail = "";
      }
    }
    const map = {
      400: "Google rechazó la petición",
      401: "La sesión de Google no es válida",
      403: "Google denegó el permiso. Revisa los interruptores y vuelve a conectar",
      404: "No se encontró el recurso en Google",
      429: "Google limitó las peticiones. Espera un momento",
    };
    const base = map[res.status] || `Google respondió ${res.status}`;
    throw new Error(detail ? `${base} (${String(detail).slice(0, 160)})` : base);
  }
  if (options.raw === "buffer") return Buffer.from(await res.arrayBuffer());
  const type = res.headers.get("content-type") || "";
  if (options.text || !/json/i.test(type)) return res.text();
  return res.json();
}

/* ---------------- Utilidades ---------------- */

function pad(n) {
  return String(n).padStart(2, "0");
}

function localDay(offset = 0) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + offset);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start, end];
}

function parseDay(value) {
  const d = new Date(`${String(value || "").slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) throw new Error("Fecha no válida. Usa AAAA-MM-DD.");
  return d;
}

function localStamp(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

function decodeBase64Url(value) {
  try {
    return Buffer.from(String(value || ""), "base64url").toString("utf8");
  } catch {
    return "";
  }
}

function validEmail(value) {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(value || "").trim());
}

function parseEmailList(value) {
  const list = Array.isArray(value) ? value : String(value || "").split(/[;,\s]+/);
  const seen = [];
  for (const item of list) {
    const email = String(item || "").trim();
    if (validEmail(email) && !seen.includes(email.toLowerCase())) seen.push(email.toLowerCase());
  }
  return seen.slice(0, 20);
}

function cleanHeader(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

/* ---------------- Google Calendar ---------------- */

function toRfc3339(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(v)) return v;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha u hora no válida: ${v}. Usa AAAA-MM-DDTHH:MM.`);
  return d.toISOString();
}

function calendarTimes(action) {
  const startRaw = String(action.inicio ?? "").trim();
  if (!startRaw) throw new Error("Falta el inicio del evento (AAAA-MM-DD o AAAA-MM-DDTHH:MM).");
  const allDay = !!action.todo_el_dia || /^\d{4}-\d{2}-\d{2}$/.test(startRaw);
  if (allDay) {
    const startDate = startRaw.slice(0, 10);
    let endDate = String(action.fin ?? "").slice(0, 10);
    if (!endDate || endDate <= startDate) {
      const d = parseDay(startDate);
      d.setDate(d.getDate() + 1);
      endDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    return { start: { date: startDate }, end: { date: endDate } };
  }
  const startIso = toRfc3339(startRaw);
  let endIso = toRfc3339(action.fin);
  if (!endIso) endIso = new Date(new Date(startIso).getTime() + 3600000).toISOString();
  return { start: { dateTime: startIso }, end: { dateTime: endIso } };
}

async function calendarListEvents(action) {
  let start;
  let end;
  const cuando = String(action.cuando || "").toLowerCase();
  const desde = action.desde ? parseDay(action.desde) : null;
  const hasta = action.hasta ? parseDay(action.hasta) : null;
  if (cuando === "manana" || cuando === "mañana") {
    [start, end] = localDay(1);
  } else if (cuando === "semana") {
    [start] = localDay(0);
    end = new Date(start);
    end.setDate(end.getDate() + 7);
  } else if (desde) {
    start = desde;
    end = hasta ? new Date(hasta) : new Date(desde);
    end.setDate(end.getDate() + 1);
  } else {
    [start, end] = localDay(0);
  }
  if (end <= start) {
    end = new Date(start);
    end.setDate(end.getDate() + 1);
  }
  const max = Math.min(30, Math.max(1, Number(action.max) || 20));
  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: String(max),
  });
  const data = await apiFetch(`${API}/calendar/v3/calendars/primary/events?${params}`);
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) return { ok: true, text: `No hay eventos entre ${localStamp(start)} y ${localStamp(end)}.` };
  const lines = items.map((e) => {
    const s = e.start?.dateTime || e.start?.date || "";
    const en = e.end?.dateTime || e.end?.date || "";
    const extras = [];
    if (e.location) extras.push(e.location);
    if (Array.isArray(e.attendees) && e.attendees.length) extras.push(`${e.attendees.length} invitados`);
    return `- ${e.summary || "(sin título)"} · ${s}${en ? ` → ${en}` : ""}${extras.length ? ` · ${extras.join(" · ")}` : ""} · id: ${e.id}`;
  });
  return { ok: true, text: `Eventos (${items.length}):\n${lines.join("\n")}` };
}

async function resolveEventId(action) {
  if (action.id) return String(action.id).slice(0, 300);
  const q = String(action.buscar || action.titulo || "").trim();
  if (!q) throw new Error("Falta el id del evento o un texto para buscarlo.");
  const params = new URLSearchParams({
    q,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "5",
    timeMin: new Date(Date.now() - 30 * 86400000).toISOString(),
  });
  const data = await apiFetch(`${API}/calendar/v3/calendars/primary/events?${params}`);
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) throw new Error(`No encontré ningún evento que coincida con «${q}».`);
  return String(items[0].id);
}

async function calendarCreateEvent(action) {
  const summary = String(action.titulo || "").trim().slice(0, 200);
  if (!summary) throw new Error("Falta el título del evento.");
  const times = calendarTimes(action);
  const body = { summary, ...times };
  if (action.descripcion) body.description = String(action.descripcion).slice(0, 5000);
  if (action.ubicacion) body.location = String(action.ubicacion).slice(0, 300);
  const attendees = parseEmailList(action.invitados);
  if (attendees.length) body.attendees = attendees.map((email) => ({ email }));
  const url = `${API}/calendar/v3/calendars/primary/events?sendUpdates=${attendees.length ? "all" : "none"}`;
  const data = await apiFetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return {
    ok: true,
    text: `Evento creado: «${data.summary || summary}» (id: ${data.id}).${
      data.htmlLink ? ` Enlace: ${data.htmlLink}` : ""
    }${attendees.length ? ` Invitaciones enviadas a: ${attendees.join(", ")}.` : ""}`,
  };
}

async function calendarUpdateEvent(action) {
  const id = encodeURIComponent(await resolveEventId(action));
  const body = {};
  if (action.titulo) body.summary = String(action.titulo).slice(0, 200);
  if (action.descripcion !== undefined) body.description = String(action.descripcion).slice(0, 5000);
  if (action.ubicacion !== undefined) body.location = String(action.ubicacion).slice(0, 300);
  if (action.inicio) {
    const times = calendarTimes(action);
    body.start = times.start;
    body.end = times.end;
  } else if (action.fin) {
    const current = await apiFetch(`${API}/calendar/v3/calendars/primary/events/${id}`);
    const existing = current.start?.date || current.start?.dateTime || "";
    const times = calendarTimes({ ...action, inicio: existing });
    body.start = times.start;
    body.end = times.end;
  }
  const attendees = action.invitados !== undefined ? parseEmailList(action.invitados) : null;
  if (attendees) body.attendees = attendees.map((email) => ({ email }));
  if (!Object.keys(body).length) throw new Error("No indicaste qué cambiar del evento.");
  const data = await apiFetch(
    `${API}/calendar/v3/calendars/primary/events/${id}?sendUpdates=${attendees && attendees.length ? "all" : "none"}`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  return {
    ok: true,
    text: `Evento actualizado: «${data.summary || action.titulo || ""}» (id: ${data.id}).`,
  };
}

async function calendarDeleteEvent(action) {
  const id = encodeURIComponent(await resolveEventId(action));
  await apiFetch(`${API}/calendar/v3/calendars/primary/events/${id}?sendUpdates=all`, {
    method: "DELETE",
  });
  return { ok: true, text: "Evento borrado de Google Calendar." };
}

/* ---------------- Gmail ---------------- */

function gmailHeader(message, name) {
  const headers = message?.payload?.headers || [];
  const found = headers.find((h) => String(h.name || "").toLowerCase() === name.toLowerCase());
  return found ? String(found.value || "") : "";
}

function findGmailPart(part, mime) {
  if (!part || typeof part !== "object") return "";
  if (part.mimeType === mime && part.body?.data) return decodeBase64Url(part.body.data);
  for (const child of part.parts || []) {
    const value = findGmailPart(child, mime);
    if (value) return value;
  }
  return "";
}

async function gmailSearchEmails(action) {
  const q = String(action.consulta || "").trim().slice(0, 300);
  const max = Math.min(10, Math.max(1, Number(action.max) || 8));
  const params = new URLSearchParams({ maxResults: String(max) });
  if (q) params.set("q", q);
  const data = await apiFetch(`${GMAIL_API}/gmail/v1/users/me/messages?${params}`);
  const ids = (data.messages || [])
    .map((m) => m.id)
    .filter(Boolean)
    .slice(0, max);
  if (!ids.length) {
    return { ok: true, text: q ? `No encontré correos para «${q}».` : "El buzón no tiene correos." };
  }
  const rows = await Promise.all(
    ids.map(async (id) => {
      try {
        const msg = await apiFetch(
          `${GMAIL_API}/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        );
        const from = gmailHeader(msg, "From") || "?";
        const subject = gmailHeader(msg, "Subject") || "(sin asunto)";
        const date = gmailHeader(msg, "Date");
        const snippet = msg.snippet ? `\n  ${String(msg.snippet).slice(0, 200)}` : "";
        return `- id: ${id} · De: ${from} · Asunto: ${subject}${date ? ` · ${date}` : ""}${snippet}`;
      } catch (error) {
        return `- id: ${id} · no se pudo leer (${error?.message || "error"})`;
      }
    }),
  );
  return { ok: true, text: `Correos (${rows.length}):\n${rows.join("\n")}` };
}

async function gmailReadEmail(action) {
  const id = String(action.id || "").trim().slice(0, 300);
  if (!id) throw new Error("Falta el id del correo. Búscalo antes con gmail_search_emails.");
  const msg = await apiFetch(`${GMAIL_API}/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`);
  const plain = findGmailPart(msg.payload, "text/plain");
  const html = plain ? "" : findGmailPart(msg.payload, "text/html");
  const body = (plain || stripHtml(html)).replace(/\r/g, "").trim().slice(0, 8000);
  return {
    ok: true,
    text: `De: ${gmailHeader(msg, "From")}\nPara: ${gmailHeader(msg, "To")}\nAsunto: ${gmailHeader(
      msg,
      "Subject",
    )}\nFecha: ${gmailHeader(msg, "Date")}\n\n${body || "(sin texto legible)"}`,
  };
}

function encodeHeaderWord(value) {
  const clean = cleanHeader(value);
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function buildRawMessage(action) {
  const to = parseEmailList(action.para ?? action.to);
  const cc = parseEmailList(action.cc);
  const bcc = parseEmailList(action.cco ?? action.bcc);
  if (!to.length) {
    throw new Error("Falta una dirección válida en «para». Puedes buscarla antes con contacts_search.");
  }
  const subject = String(action.asunto ?? action.subject ?? "").trim().slice(0, 300);
  const bodyText = String(action.cuerpo ?? action.body ?? action.contenido ?? "").replace(/\r\n/g, "\n").slice(0, 40000);
  if (!bodyText.trim()) throw new Error("Falta el texto del correo.");
  const lines = [];
  lines.push(`To: ${to.join(", ")}`);
  if (cc.length) lines.push(`Cc: ${cc.join(", ")}`);
  if (bcc.length) lines.push(`Bcc: ${bcc.join(", ")}`);
  lines.push(
    `Subject: ${encodeHeaderWord(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
  );
  const encodedBody = Buffer.from(bodyText, "utf8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n");
  const raw = Buffer.from(`${lines.join("\r\n")}\r\n${encodedBody}`, "utf8").toString("base64url");
  return { raw, to };
}

async function gmailCreateDraft(action) {
  const { raw, to } = buildRawMessage(action);
  const data = await apiFetch(`${GMAIL_API}/gmail/v1/users/me/drafts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: { raw } }),
  });
  return {
    ok: true,
    text: `Borrador creado para ${to.join(", ")} (id: ${data.id}). No se ha enviado.`,
  };
}

async function gmailSendEmail(action) {
  const { raw, to } = buildRawMessage(action);
  const data = await apiFetch(`${GMAIL_API}/gmail/v1/users/me/messages/send`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  return { ok: true, text: `Correo enviado a ${to.join(", ")} (id: ${data.id}).` };
}

/* ---------------- Google Tasks ---------------- */

async function taskLists() {
  const data = await apiFetch(`${TASKS_API}/tasks/v1/users/@me/lists?maxResults=100`);
  return Array.isArray(data.items) ? data.items : [];
}

async function resolveTaskList(name) {
  const value = String(name || "").trim();
  if (!value || /^(@default|default|predeterminada|principal|mi lista)$/i.test(value)) return "@default";
  const lower = value.toLowerCase();
  const lists = await taskLists();
  const found =
    lists.find((l) => String(l.title || "").toLowerCase() === lower) ||
    lists.find((l) => String(l.title || "").toLowerCase().includes(lower));
  if (found) return found.id;
  if (/^[A-Za-z0-9_=-]{8,}$/.test(value)) return value;
  throw new Error(`No encontré la lista de tareas «${value}».`);
}

function taskListPath(id) {
  return id === "@default" ? "@default" : encodeURIComponent(id);
}

async function tasksList(action) {
  const list = taskListPath(await resolveTaskList(action.lista));
  const params = new URLSearchParams({ showCompleted: "false", showHidden: "false", maxResults: "50" });
  const data = await apiFetch(`${TASKS_API}/tasks/v1/lists/${list}/tasks?${params}`);
  let items = Array.isArray(data.items) ? data.items : [];
  const due = String(action.fecha || "").trim().slice(0, 10);
  if (due) items = items.filter((t) => !t.due || String(t.due).slice(0, 10) <= due);
  if (!items.length) {
    return { ok: true, text: due ? `No hay tareas pendientes para ${due}.` : "No hay tareas pendientes." };
  }
  const lines = items.slice(0, 30).map((t) => {
    const bits = [];
    if (t.due) bits.push(`vence: ${String(t.due).slice(0, 10)}`);
    if (t.notes) bits.push(String(t.notes).slice(0, 140));
    return `- ${t.title || "(sin título)"}${bits.length ? ` · ${bits.join(" · ")}` : ""} · id: ${t.id}`;
  });
  return { ok: true, text: `Tareas pendientes (${items.length}):\n${lines.join("\n")}` };
}

async function tasksCreate(action) {
  const title = String(action.titulo || "").trim().slice(0, 300);
  if (!title) throw new Error("Falta el título de la tarea.");
  const list = taskListPath(await resolveTaskList(action.lista));
  const body = { title };
  if (action.notas) body.notes = String(action.notas).slice(0, 2000);
  const due = String(action.fecha || "").trim().slice(0, 10);
  if (due) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error("La fecha de la tarea debe ser AAAA-MM-DD.");
    body.due = `${due}T00:00:00.000Z`;
  }
  const data = await apiFetch(`${TASKS_API}/tasks/v1/lists/${list}/tasks`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return {
    ok: true,
    text: `Tarea creada: «${data.title || title}»${due ? ` para el ${due}` : ""} (id: ${data.id}).`,
  };
}

async function tasksComplete(action) {
  const list = taskListPath(await resolveTaskList(action.lista));
  let id = String(action.id || "").trim().slice(0, 300);
  if (!id) {
    const q = String(action.titulo || action.buscar || "").trim().toLowerCase();
    if (!q) throw new Error("Falta el id o el título de la tarea.");
    const data = await apiFetch(`${TASKS_API}/tasks/v1/lists/${list}/tasks?showCompleted=false&maxResults=100`);
    const items = Array.isArray(data.items) ? data.items : [];
    const found =
      items.find((t) => String(t.title || "").toLowerCase() === q) ||
      items.find((t) => String(t.title || "").toLowerCase().includes(q));
    if (!found) throw new Error(`No encontré una tarea pendiente que coincida con «${q}».`);
    id = found.id;
  }
  await apiFetch(`${TASKS_API}/tasks/v1/lists/${list}/tasks/${encodeURIComponent(id)}/complete`, {
    method: "POST",
  });
  return { ok: true, text: "Tarea marcada como completada." };
}

/* ---------------- Google Drive, Docs y Sheets ---------------- */

function driveTypeLabel(mime) {
  const m = String(mime || "");
  if (m === "application/pdf") return "PDF";
  if (m === "application/vnd.google-apps.document") return "Google Doc";
  if (m === "application/vnd.google-apps.spreadsheet") return "Hoja de cálculo";
  if (m === "application/vnd.google-apps.presentation") return "Presentación";
  if (m === "application/vnd.google-apps.folder") return "Carpeta";
  if (m.startsWith("text/")) return "Texto";
  if (m === "application/json") return "JSON";
  if (m === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "Word";
  if (m === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") return "Excel";
  return m || "Archivo";
}

function driveTypeQuery(tipo) {
  const t = String(tipo || "").toLowerCase().trim();
  if (!t) return "";
  if (t === "pdf" || t.includes("pdf")) return "mimeType = 'application/pdf'";
  if (t.includes("doc") || t.includes("documento")) return "mimeType = 'application/vnd.google-apps.document'";
  if (t.includes("sheet") || t.includes("hoja") || t.includes("excel") || t.includes("spreadsheet")) {
    return "mimeType = 'application/vnd.google-apps.spreadsheet'";
  }
  if (t.includes("slide") || t.includes("presentaci")) {
    return "mimeType = 'application/vnd.google-apps.presentation'";
  }
  if (t.includes("folder") || t.includes("carpeta")) return "mimeType = 'application/vnd.google-apps.folder'";
  if (t.includes("text") || t.includes("texto")) return "mimeType contains 'text/'";
  return "";
}

function escapeDriveQuery(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

const DRIVE_FIELDS = "files(id,name,mimeType,modifiedTime,size,webViewLink)";

async function driveSearchFiles(action) {
  const name = String(action.consulta || action.nombre || "").trim().slice(0, 120);
  const parts = ["trashed = false"];
  if (name) parts.push(`name contains '${escapeDriveQuery(name)}'`);
  const typeQ = driveTypeQuery(action.tipo);
  if (typeQ) parts.push(typeQ);
  const max = Math.min(25, Math.max(1, Number(action.max) || 12));
  const params = new URLSearchParams({
    q: parts.join(" and "),
    pageSize: String(max),
    orderBy: "modifiedTime desc",
    fields: DRIVE_FIELDS,
  });
  const data = await apiFetch(`${API}/drive/v3/files?${params}`);
  const files = Array.isArray(data.files) ? data.files : [];
  if (!files.length) return { ok: true, text: "No encontré archivos en Drive con esa búsqueda." };
  const lines = files.map(
    (f) =>
      `- ${f.name} · ${driveTypeLabel(f.mimeType)} · modificado ${String(f.modifiedTime || "").slice(0, 10)} · id: ${f.id}`,
  );
  return { ok: true, text: `Archivos (${files.length}):\n${lines.join("\n")}` };
}

async function resolveDriveFile(action) {
  if (action.id) return String(action.id).slice(0, 300);
  const q = String(action.consulta || action.nombre || "").trim().slice(0, 120);
  if (!q) throw new Error("Falta el id o el nombre del archivo de Drive.");
  const parts = ["trashed = false", `name contains '${escapeDriveQuery(q)}'`];
  const typeQ = driveTypeQuery(action.tipo);
  if (typeQ) parts.push(typeQ);
  const params = new URLSearchParams({
    q: parts.join(" and "),
    pageSize: "5",
    orderBy: "modifiedTime desc",
    fields: "files(id,name,mimeType,webViewLink)",
  });
  const data = await apiFetch(`${API}/drive/v3/files?${params}`);
  const files = Array.isArray(data.files) ? data.files : [];
  if (!files.length) throw new Error(`No encontré ningún archivo en Drive con «${q}».`);
  return files[0].id;
}

async function driveReadFile(action) {
  const id = encodeURIComponent(await resolveDriveFile(action));
  const meta = await apiFetch(`${API}/drive/v3/files/${id}?fields=id,name,mimeType,webViewLink,size`);
  const mime = String(meta.mimeType || "");
  let text = "";
  if (mime === "application/vnd.google-apps.document") {
    text = await apiFetch(`${API}/drive/v3/files/${id}/export?mimeType=text/plain`, { text: true, timeout: 30000 });
  } else if (mime === "application/vnd.google-apps.spreadsheet") {
    text = await apiFetch(`${API}/drive/v3/files/${id}/export?mimeType=text/csv`, { text: true, timeout: 30000 });
  } else if (mime === "application/vnd.google-apps.presentation") {
    text = await apiFetch(`${API}/drive/v3/files/${id}/export?mimeType=text/plain`, { text: true, timeout: 30000 });
  } else if (
    mime.startsWith("text/") ||
    /(json|xml|csv|markdown|plain)/i.test(mime) ||
    /\.(txt|md|csv|json|log|xml|html?|yml|yaml)$/i.test(meta.name || "")
  ) {
    text = await apiFetch(`${API}/drive/v3/files/${id}?alt=media`, { text: true, timeout: 30000 });
  } else {
    return {
      ok: true,
      text: `El archivo «${meta.name}» (${driveTypeLabel(mime)}) no es un documento de texto que pueda leer directamente.${
        meta.webViewLink ? ` Enlace: ${meta.webViewLink}` : ""
      }`,
    };
  }
  text = String(text || "").trim();
  if (!text) return { ok: true, text: `El archivo «${meta.name}» está vacío o no tiene texto legible.` };
  const truncated = text.length > 12000;
  return {
    ok: true,
    text: `Contenido de «${meta.name}»${truncated ? " (recortado)" : ""}:\n${text.slice(0, 12000)}`,
  };
}

async function docsCreateNote(action) {
  const title = String(action.titulo || "Nota de Zoraq").trim().slice(0, 200) || "Nota de Zoraq";
  const content = String(action.contenido ?? action.texto ?? "").trim().slice(0, 100000);
  if (!content) throw new Error("Falta el contenido de la nota.");
  const boundary = `zoraq${crypto.randomBytes(12).toString("hex")}`;
  const metadata = JSON.stringify({ name: title, mimeType: "application/vnd.google-apps.document" });
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n`,
      "utf8",
    ),
    Buffer.from(content, "utf8"),
    Buffer.from(`\r\n--${boundary}--\r\n`, "utf8"),
  ]);
  const data = await apiFetch(
    `${API}/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink`,
    {
      method: "POST",
      headers: { "content-type": `multipart/related; boundary=${boundary}` },
      body,
      timeout: 30000,
    },
  );
  return {
    ok: true,
    text: `Nota creada en Google Docs: «${data.name || title}» (id: ${data.id}).${
      data.webViewLink ? ` Enlace: ${data.webViewLink}` : ""
    }`,
  };
}

/* ---------------- Google Contacts (People API) ---------------- */

async function contactsSearch(action) {
  const query = String(action.consulta || action.nombre || action.email || "").trim().slice(0, 100);
  let people = [];
  if (query) {
    const params = new URLSearchParams({ query, readMask: "names,emailAddresses", pageSize: "10" });
    const data = await apiFetch(`${PEOPLE_API}/v1/people:searchContacts?${params}`);
    people = (data.results || []).map((r) => r.person).filter(Boolean);
  } else {
    const params = new URLSearchParams({
      personFields: "names,emailAddresses",
      pageSize: "30",
      sortOrder: "FIRST_NAME_ASCENDING",
    });
    const data = await apiFetch(`${PEOPLE_API}/v1/people/me/connections?${params}`);
    people = Array.isArray(data.connections) ? data.connections : [];
  }
  const rows = [];
  for (const person of people) {
    const name = person?.names?.[0]?.displayName || "(sin nombre)";
    const emails = (person?.emailAddresses || []).map((e) => e.value).filter(Boolean);
    if (!emails.length) continue;
    rows.push(`- ${name}: ${emails.join(", ")}`);
    if (rows.length >= 15) break;
  }
  if (!rows.length) {
    return {
      ok: true,
      text: query ? `No encontré contactos que coincidan con «${query}».` : "No hay contactos con correo.",
    };
  }
  return { ok: true, text: `Contactos:\n${rows.join("\n")}` };
}

/* ---------------- Despachador de acciones ---------------- */

async function runAction(action, enabled = {}) {
  const kind = String(action?.accion || action?.action || "")
    .trim()
    .toLowerCase();
  const permission = ACTION_PERMISSION[kind];
  if (!permission) return { ok: false, error: `Acción de Google no válida: ${kind || "(vacía)"}.` };
  if (!enabled || !enabled[permission]) {
    return {
      ok: false,
      error: `«${PERMISSION_LABELS[permission]}» está desactivado en Ajustes → Integraciones → Google.`,
    };
  }
  const store = loadStore();
  if (!hasTokens(store)) return { ok: false, error: NO_CONNECTION };
  const granted = store.tokens.scopes || [];
  const missing = SCOPES[permission].filter((scope) => !granted.includes(scope));
  if (missing.length) {
    return {
      ok: false,
      error: `Falta el permiso «${PERMISSION_LABELS[permission]}» en Google. Pulsa Conectar con Google en Ajustes → Integraciones → Google.`,
    };
  }
  try {
    switch (kind) {
      case "calendar_list_events":
        return await calendarListEvents(action);
      case "calendar_create_event":
        return await calendarCreateEvent(action);
      case "calendar_update_event":
        return await calendarUpdateEvent(action);
      case "calendar_delete_event":
        return await calendarDeleteEvent(action);
      case "gmail_search_emails":
        return await gmailSearchEmails(action);
      case "gmail_read_email":
        return await gmailReadEmail(action);
      case "gmail_create_draft":
        return await gmailCreateDraft(action);
      case "gmail_send_email":
        return await gmailSendEmail(action);
      case "tasks_list":
        return await tasksList(action);
      case "tasks_create":
        return await tasksCreate(action);
      case "tasks_complete":
        return await tasksComplete(action);
      case "drive_search_files":
        return await driveSearchFiles(action);
      case "drive_read_file":
        return await driveReadFile(action);
      case "docs_create_note":
        return await docsCreateNote(action);
      case "contacts_search":
        return await contactsSearch(action);
      default:
        return { ok: false, error: "Acción de Google no válida." };
    }
  } catch (error) {
    return { ok: false, error: error?.message || "No se pudo completar la acción de Google." };
  }
}

module.exports = {
  SCOPES,
  PERMISSION_LABELS,
  status,
  configure,
  importCredentials,
  connect,
  disconnect,
  runAction,
  stop,
};
