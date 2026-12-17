/**
 * Almacén local de proveedores. Las claves de API se cifran con safeStorage
 * de Electron (DPAPI en Windows, Keychain en macOS, libsecret/kwallet en Linux)
 * y se guardan en la carpeta de datos del usuario, nunca dentro del proyecto.
 */

const { app, safeStorage } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const PROVIDER_IDS = ["gemini", "openai", "anthropic", "ollama", "custom"];

const DEFAULTS = {
  gemini: { model: "gemini-3.5-flash-lite", endpoint: "" },
  openai: { model: "gpt-4o-mini", endpoint: "https://api.openai.com/v1" },
  anthropic: { model: "claude-sonnet-4-5", endpoint: "https://api.anthropic.com/v1" },
  ollama: { model: "", endpoint: "http://127.0.0.1:11434" },
  custom: { model: "", endpoint: "" },
};

function storeFile() {
  return path.join(app.getPath("userData"), "providers.json");
}

function cleanText(value, max = 400) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function encryptKey(value) {
  const key = cleanText(value, 500);
  if (!key) return { enc: false, value: "" };
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return { enc: true, value: safeStorage.encryptString(key).toString("base64") };
    }
  } catch {
    /* sin cifrado disponible: se guarda en local sin cifrar */
  }
  return { enc: false, value: key };
}

function decryptKey(stored) {
  if (!stored || !stored.value) return "";
  if (!stored.enc) return String(stored.value);
  try {
    return safeStorage.decryptString(Buffer.from(String(stored.value), "base64"));
  } catch {
    return "";
  }
}

function emptyStore() {
  const providers = {};
  for (const id of PROVIDER_IDS) {
    providers[id] = {
      apiKey: "",
      endpoint: DEFAULTS[id].endpoint,
      model: DEFAULTS[id].model,
      temperature: 0.8,
      tone: "directo",
      lang: "es-ES",
    };
  }
  return { version: 1, active: "gemini", providers };
}

function cleanProvider(id, input = {}) {
  const def = DEFAULTS[id];
  return {
    apiKey: typeof input.apiKey === "string" ? input.apiKey.trim() : "",
    endpoint: cleanText(input.endpoint, 500) || def.endpoint,
    model: cleanText(input.model, 200) || def.model,
    temperature: cleanNumber(input.temperature, 0, 2, 0.8),
    tone: ["directo", "tecnico", "creativo", "conciso"].includes(input.tone) ? input.tone : "directo",
    lang: cleanText(input.lang, 20) || "es-ES",
  };
}

function load() {
  const file = storeFile();
  let raw = null;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    raw = null;
  }
  const base = emptyStore();
  if (!raw || typeof raw !== "object") return base;

  const active = PROVIDER_IDS.includes(raw.active) ? raw.active : "gemini";
  const providers = {};
  for (const id of PROVIDER_IDS) {
    const saved = raw.providers?.[id] ?? {};
    const key = saved.apiKey && typeof saved.apiKey === "object" ? decryptKey(saved.apiKey) : "";
    providers[id] = cleanProvider(id, {
      apiKey: key,
      endpoint: saved.endpoint,
      model: saved.model,
      temperature: saved.temperature,
      tone: saved.tone,
      lang: saved.lang,
    });
  }
  return { version: 1, active, providers };
}

function save(input = {}) {
  const current = load();
  const active = PROVIDER_IDS.includes(input.active) ? input.active : current.active;
  const output = { version: 1, active, providers: {} };

  for (const id of PROVIDER_IDS) {
    const source = input.providers?.[id] ?? current.providers?.[id] ?? {};
    const clean = cleanProvider(id, source);
    output.providers[id] = { ...clean, apiKey: encryptKey(clean.apiKey) };
  }

  const file = storeFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(output, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* Windows no usa permisos POSIX */
  }

  // Devuelve la versión descifrada para que la interfaz siga trabajando igual.
  const decrypted = {};
  for (const id of PROVIDER_IDS) {
    decrypted[id] = cleanProvider(id, { ...output.providers[id], apiKey: decryptKey(output.providers[id].apiKey) });
  }
  return { version: 1, active, providers: decrypted, encrypted: safeStorage.isEncryptionAvailable() };
}

module.exports = { PROVIDER_IDS, DEFAULTS, load, save, storeFile };
