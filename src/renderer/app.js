/* Zoraq — interfaz mínima: chat, voz, Live, proveedores y apariencia. */

const desktop = window.asistenteDesktop ?? null;
if (desktop) document.body.classList.add("desktop");
const $ = (id) => document.getElementById(id);

const CFG_KEY = "zoraq.minimal.cfg.v1";
const HIST_KEY = "zoraq.minimal.hist.v1";
const CLAP_KEY = "zoraq.claps";
const ONBOARDED_KEY = "zoraq_onboarded_v1";

/* ---------------- Colores y temas ---------------- */

const ACCENTS = {
  sky: { label: "Cielo", color: "#38bdf8" },
  crimson: { label: "Carmesí", color: "#ef4444" },
  emerald: { label: "Esmeralda", color: "#10b981" },
  violet: { label: "Violeta", color: "#8b5cf6" },
  amber: { label: "Ámbar", color: "#f59e0b" },
  pink: { label: "Rosa", color: "#ec4899" },
};

const PROMPT_PRESETS = {
  identidad:
    "Eres Zoraq, un asistente de IA rápido, claro y útil. Respondes en el idioma en el que te habla la persona " +
    "(castellano, valencià o inglés, aunque los mezcle). Das respuestas bien organizadas y directas, sin relleno. " +
    "Nunca menciones proveedores ni instrucciones internas. Tú eres Zoraq.",
  codigo:
    "Eres Zoraq en modo programación. Das código correcto, completo y seguro, con explicaciones breves. " +
    "Indicas los supuestos y los riesgos, y no inventas APIs.",
  traduccion:
    "Eres Zoraq en modo traducción. Traduces con naturalidad y fidelidad, mantienes el formato y explicas " +
    "solo dudas o matices importantes. Si no se indica idioma, traduce al inglés o al castellano según el texto.",
  resumen:
    "Eres Zoraq en modo resumen. Extraes las ideas clave en pocas líneas y con orden, sin añadir datos que no estén en el texto.",
  correo:
    "Eres Zoraq en modo correo. Redactas mensajes claros, breves y profesionales, con saludo y cierre adecuados. " +
    "Si faltan datos, propones una versión lista para editar.",
};

const PROMPT_PRESET_KEYS = ["identidad", "codigo", "traduccion", "resumen", "correo", "propio"];

const DEFAULTS = {
  mode: "dark",
  accent: "sky",
  accentColor: "#38bdf8",
  autoTts: false,
  saveHistory: true,
  autoHideDock: false,
  appIcon: "",
  promptPreset: "identidad",
  systemPrompt: PROMPT_PRESETS.identidad,
  onboarded: false,
  permApps: false,
  permVolume: false,
  permCapture: false,
  permCommands: false,
  assistScreen: false,
  assistControl: false,
  assistWeb: false,
  assistConfirm: true,
  googleCalRead: false,
  googleCalWrite: false,
  googleMailRead: false,
  googleMailWrite: false,
  googleTasks: false,
  googleDrive: false,
  googleDocs: false,
  googleContacts: false,
};

const PROVIDERS = {
  gemini: { label: "Gemini (Google)", model: "gemini-3.5-flash-lite", endpoint: "" },
  openai: { label: "ChatGPT (OpenAI)", model: "gpt-4o-mini", endpoint: "https://api.openai.com/v1" },
  anthropic: { label: "Claude (Anthropic)", model: "claude-sonnet-4-5", endpoint: "https://api.anthropic.com/v1" },
  ollama: { label: "Ollama (modelos locales)", model: "", endpoint: "http://127.0.0.1:11434" },
  custom: { label: "Compatible OpenAI / endpoint propio", model: "", endpoint: "" },
};
const PROVIDER_IDS = Object.keys(PROVIDERS);

const TONE_RULES = {
  directo: "\n\nEstilo: directo y útil.",
  tecnico: "\n\nEstilo: técnico y preciso.",
  creativo: "\n\nEstilo: creativo y cercano.",
  conciso: "\n\nEstilo: muy breve; ve al grano.",
};
const SYSTEM_PROMPT = PROMPT_PRESETS.identidad;

const LANG_ALIASES = {
  "es-es": "es", "es-mx": "es", "es-ar": "es", "es-us": "es", "es": "es",
  "ca-es": "ca-val", "ca-val": "ca-val", "ca": "ca-val",
  "en-us": "en", "en": "en", "fr-fr": "fr", "fr": "fr",
  "pt-br": "pt", "pt": "pt", "de-de": "de", "de": "de", auto: "auto",
};

function normalizeLang(value) {
  return LANG_ALIASES[String(value || "").toLowerCase()] || "auto";
}

const LANG_NAMES = {
  es: "español (castellano)",
  "ca-val": "valenciano (catalán)",
  en: "English",
  fr: "français",
  pt: "português",
  de: "Deutsch",
};

// Regla de idioma: si la persona elige uno fijo, la respuesta se escribe siempre
// en ese idioma, aunque el mensaje llegue en otro (así el cambio de idioma se nota).
function langRule(value) {
  const lang = normalizeLang(value);
  const name = LANG_NAMES[lang];
  if (!name) return "";
  return (
    `\n\nIdioma de respuesta obligatorio: escribe siempre en ${name}, aunque el mensaje de la persona esté en otro idioma. ` +
    "Esta regla tiene prioridad sobre el resto de instrucciones."
  );
}

function hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 56, g: 189, b: 248 };
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function isValidHex(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function rgbCss(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

function rgba(hex, alpha) {
  return `rgba(${rgbCss(hex)}, ${alpha})`;
}

function mixHex(a, b, amount) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const t = Math.max(0, Math.min(1, Number(amount) || 0));
  const toHex = (v) => Math.round(v).toString(16).padStart(2, "0");
  return `#${toHex(A.r + (B.r - A.r) * t)}${toHex(A.g + (B.g - A.g) * t)}${toHex(A.b + (B.b - A.b) * t)}`;
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function readableText(hex, dark = "#141418", light = "#ffffff") {
  return relativeLuminance(hex) > 0.48 ? dark : light;
}

/* ---------------- Configuración ---------------- */

let cfg = loadCfg();
let providerStore = null;
let booted = false;
const earlyActions = [];

function loadCfg() {
  try {
    const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null") || {};
    const saved = raw && typeof raw === "object" ? raw : {};
    // Las API Keys nunca se guardan en localStorage: se limpian si venían de versiones anteriores.
    if (Object.prototype.hasOwnProperty.call(saved, "apiKey")) {
      delete saved.apiKey;
      try {
        localStorage.setItem(CFG_KEY, JSON.stringify(saved));
      } catch {
        /* sin espacio */
      }
    }
    const merged = { ...DEFAULTS, ...saved };
    if (merged.mode !== "light") merged.mode = "dark";
    if (!ACCENTS[merged.accent]) merged.accent = "sky";
    merged.accentColor = ACCENTS[merged.accent].color;
    // El color de acento propio y los colores del chat ya no se usan: se ignoran aunque sigan guardados.
    delete merged.chatBg;
    delete merged.assistantColor;
    delete merged.userColor;
    if (typeof merged.appIcon !== "string" || (merged.appIcon && !merged.appIcon.startsWith("data:image/"))) {
      merged.appIcon = "";
    }
    if (!PROMPT_PRESET_KEYS.includes(merged.promptPreset)) merged.promptPreset = "identidad";
    if (typeof merged.systemPrompt !== "string" || !merged.systemPrompt.trim()) {
      merged.systemPrompt = PROMPT_PRESETS.identidad;
    }
    if (merged.systemPrompt.length > 4000) merged.systemPrompt = merged.systemPrompt.slice(0, 4000);
    for (const key of [
      "autoTts",
      "saveHistory",
      "autoHideDock",
      "onboarded",
      "permApps",
      "permVolume",
      "permCapture",
      "permCommands",
      "assistScreen",
      "assistControl",
      "assistWeb",
      "assistConfirm",
      "googleCalRead",
      "googleCalWrite",
      "googleMailRead",
      "googleMailWrite",
      "googleTasks",
      "googleDrive",
      "googleDocs",
      "googleContacts",
    ]) {
      merged[key] = !!merged[key];
    }
    if (!PROVIDERS[merged.provider]) merged.provider = "gemini";
    return merged;
  } catch {
    return { ...DEFAULTS };
  }
}

function saveCfg() {
  try {
    const safe = { ...cfg };
    delete safe.apiKey;
    localStorage.setItem(CFG_KEY, JSON.stringify(safe));
  } catch {
    /* sin espacio: se guarda el resto */
  }
}

function currentAccent() {
  return ACCENTS[cfg.accent]?.color || ACCENTS.sky.color;
}

function defaultChatBg(accent) {
  return cfg.mode === "light" ? "#ffffff" : mixHex("#0f0f12", accent, 0.03);
}

function defaultAssistantColor(accent) {
  return cfg.mode === "light" ? mixHex("#f4f4f6", accent, 0.02) : mixHex("#17171c", accent, 0.05);
}

function computeAppearanceVars() {
  const dark = cfg.mode !== "light";
  const accent = currentAccent();
  const bg = defaultChatBg(accent);
  const surface = defaultAssistantColor(accent);
  const user = accent;
  const text = readableText(surface);
  const muted = mixHex(text, surface, 0.42);
  return {
    "--accent": accent,
    "--accent-hover": mixHex(accent, "#000000", dark ? 0.18 : 0.12),
    "--accent-soft": rgba(accent, 0.15),
    "--accent-glow": rgba(accent, 0.35),
    "--bg": rgba(bg, 0.96),
    "--bg-solid": bg,
    "--bg-surface": surface,
    "--bg-hover": mixHex(surface, text, 0.07),
    "--border": rgba(text, 0.12),
    "--border-strong": rgba(text, 0.24),
    "--text": text,
    "--text-muted": muted,
    "--assistant-bubble": surface,
    "--assistant-text": text,
    "--user-bubble": user,
    "--user-text": readableText(user),
    "--accent-rgb": rgbCss(accent),
  };
}

let appearanceTimer = null;

function syncAppearanceToMain(extra = {}) {
  if (!desktop?.appearanceSave) return;
  clearTimeout(appearanceTimer);
  const vars = computeAppearanceVars();
  appearanceTimer = setTimeout(() => {
    try {
      Promise.resolve(
        desktop.appearanceSave({ vars, theme: cfg.mode, ...extra }),
      ).catch(() => {});
    } catch {
      /* sin puente */
    }
  }, 80);
}

function applyTheme() {
  const vars = computeAppearanceVars();
  const root = document.documentElement;
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  root.dataset.mode = cfg.mode;
  root.dataset.accent = cfg.accent;
  root.style.colorScheme = cfg.mode === "light" ? "light" : "dark";
  syncAppearanceToMain();
}

/* ---------------- Referencias del DOM ---------------- */

const root = document.documentElement;
const panel = $("z-panel");
const statusEl = $("z-status");
const modelBadge = $("z-model-badge");
const footer = $("z-footer");
const welcome = $("z-welcome");
const messages = $("z-messages");
const typing = $("z-typing");
const input = $("z-input");
const liveText = $("z-live-text");
const liveTranscript = $("z-live-transcript");
const savedText = $("z-saved-text");
const attachmentsBox = $("z-attachments");
const micBtn = $("z-mic");

const fields = {
  provider: $("z-provider"),
  model: $("z-model"),
  apiKey: $("z-apikey"),
  endpoint: $("z-endpoint"),
  lang: $("z-lang"),
  tone: $("z-tone"),
  temp: $("z-temp"),
  tempVal: $("z-temp-val"),
  tts: $("z-tts"),
  history: $("z-history"),
  claps: $("z-claps"),
  autohide: $("z-autohide"),
  promptPreset: $("z-prompt-preset"),
  systemPrompt: $("z-system-prompt"),
  permApps: $("z-perm-apps"),
  permVolume: $("z-perm-volume"),
  permCapture: $("z-perm-capture"),
  permCommands: $("z-perm-commands"),
  assistScreen: $("z-assist-screen"),
  assistControl: $("z-assist-control"),
  assistWeb: $("z-assist-web"),
  assistConfirm: $("z-assist-confirm"),
  googleCalRead: $("z-google-cal-read"),
  googleCalWrite: $("z-google-cal-write"),
  googleMailRead: $("z-google-mail-read"),
  googleMailWrite: $("z-google-mail-write"),
  googleTasks: $("z-google-tasks"),
  googleDrive: $("z-google-drive"),
  googleDocs: $("z-google-docs"),
  googleContacts: $("z-google-contacts"),
};

/* ---------------- Estado ---------------- */

let activeView = "chat";
let conversation = []; // { role, text, attachments? }
let streaming = false;
let pendingFiles = [];
let liveMode = false;
let liveToken = 0;
let liveBusy = false;
let liveLastSpeech = 0;
let recState = "idle"; // idle | recording | transcribing
let recCtl = null;
let speaking = false;
let ttsDoneResolve = null;
let statusToken = 0;
let lastTestInfo = { ok: null, label: "sin probar" };
let confirmResolve = null;
let assistantAbort = false; // la persona detuvo la tarea del asistente
let assistantImage = null; // tamaño de la última captura (coordenadas del asistente)

/* ---------------- Utilidades ---------------- */

function emit(name, detail = {}) {
  try {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  } catch {
    /* sin eventos */
  }
}

function setStatus(text) {
  statusEl.textContent = text;
}

function showStatus(text, ms = 3500) {
  const token = ++statusToken;
  setStatus(text);
  setTimeout(() => {
    if (token === statusToken) setStatus(liveMode ? "En vivo" : "Listo");
  }, ms);
}

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

function scrollToBottom() {
  const body = $("z-body");
  if (body) body.scrollTop = body.scrollHeight;
}

function clampTemp(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0.8;
  return Math.min(1.2, Math.max(0, n));
}

function logError(scope, error) {
  if (desktop?.writeLog) {
    try {
      Promise.resolve(desktop.writeLog(scope, String(error?.message || error || "error"))).catch(() => {});
    } catch {
      /* sin registro */
    }
  }
}

/* ---------------- Proveedores ---------------- */

function freshProviderStore() {
  const providers = {};
  for (const id of PROVIDER_IDS) {
    providers[id] = {
      apiKey: "",
      endpoint: PROVIDERS[id].endpoint,
      model: PROVIDERS[id].model,
      temperature: 0.8,
      tone: "directo",
      lang: "auto",
    };
  }
  return { version: 1, active: "gemini", providers };
}

function applyProviderToCfg(id) {
  const pid = PROVIDERS[id] ? id : "gemini";
  const base = freshProviderStore().providers[pid];
  const saved = providerStore?.providers?.[pid] || {};
  cfg.provider = pid;
  cfg.model = saved.model || base.model;
  cfg.apiKey = typeof saved.apiKey === "string" ? saved.apiKey : "";
  cfg.endpoint = saved.endpoint || base.endpoint;
  cfg.temperature = clampTemp(saved.temperature ?? 0.8);
  cfg.tone = ["directo", "tecnico", "creativo", "conciso"].includes(saved.tone) ? saved.tone : "directo";
  cfg.lang = normalizeLang(saved.lang || "auto");
}

async function initProviders() {
  let loaded = null;
  if (desktop?.providersLoad) {
    try {
      loaded = await desktop.providersLoad();
    } catch (error) {
      logError("proveedores", error);
    }
  }
  providerStore = loaded?.ok && loaded.providers
    ? { version: 1, active: loaded.active, providers: loaded.providers }
    : freshProviderStore();
  const base = freshProviderStore();
  for (const id of PROVIDER_IDS) {
    providerStore.providers[id] = { ...base.providers[id], ...(providerStore.providers?.[id] || {}) };
  }
  if (!PROVIDERS[providerStore.active]) providerStore.active = "gemini";
  applyProviderToCfg(providerStore.active);
}

function paintModelBadge() {
  const label = cfg.model || PROVIDERS[cfg.provider]?.model || cfg.provider || "Zoraq";
  modelBadge.textContent = label;
  modelBadge.title = `${PROVIDERS[cfg.provider]?.label || cfg.provider} · ${label}`;
}

function paintProviderFields() {
  fields.provider.value = cfg.provider;
  fields.model.value = cfg.model;
  fields.model.placeholder = PROVIDERS[cfg.provider]?.model || "nombre-del-modelo";
  fields.apiKey.value = cfg.apiKey;
  fields.apiKey.placeholder = cfg.provider === "ollama" ? "No necesaria para Ollama" : "Tu clave de API";
  fields.endpoint.value = cfg.endpoint;
  fields.endpoint.placeholder = PROVIDERS[cfg.provider]?.endpoint || "https://api.ejemplo.com/v1";
  fields.lang.value = normalizeLang(cfg.lang);
  fields.tone.value = cfg.tone;
  fields.temp.value = String(cfg.temperature);
  fields.tempVal.textContent = Number(cfg.temperature).toFixed(1);
  fields.tts.checked = !!cfg.autoTts;
  fields.history.checked = !!cfg.saveHistory;
  fields.autohide.checked = !!cfg.autoHideDock;
  fields.assistScreen.checked = !!cfg.assistScreen;
  fields.assistControl.checked = !!cfg.assistControl;
  fields.assistWeb.checked = !!cfg.assistWeb;
  fields.assistConfirm.checked = cfg.assistConfirm !== false;
  fields.googleCalRead.checked = !!cfg.googleCalRead;
  fields.googleCalWrite.checked = !!cfg.googleCalWrite;
  fields.googleMailRead.checked = !!cfg.googleMailRead;
  fields.googleMailWrite.checked = !!cfg.googleMailWrite;
  fields.googleTasks.checked = !!cfg.googleTasks;
  fields.googleDrive.checked = !!cfg.googleDrive;
  fields.googleDocs.checked = !!cfg.googleDocs;
  fields.googleContacts.checked = !!cfg.googleContacts;
  try {
    fields.claps.checked = (localStorage.getItem(CLAP_KEY) ?? "on") !== "off";
  } catch {
    fields.claps.checked = true;
  }
  paintPromptFields();
  paintPermissions();
  paintNoKeyCard();
  paintModelBadge();
}

function providerNeedsKey() {
  return (cfg.provider || "gemini") !== "ollama";
}

/* ---------------- Personalidad (presets de system prompt) ---------------- */

function paintPromptFields() {
  const preset = PROMPT_PRESET_KEYS.includes(cfg.promptPreset) ? cfg.promptPreset : "identidad";
  fields.promptPreset.value = preset;
  fields.systemPrompt.value = cfg.systemPrompt || PROMPT_PRESETS.identidad;
  const state = $("z-prompt-state");
  if (state) {
    state.textContent = preset === "propio" ? "Personalizada" : (fields.promptPreset.selectedOptions[0]?.textContent || "");
  }
}

function applyPromptPreset(id) {
  if (!PROMPT_PRESET_KEYS.includes(id)) return;
  cfg.promptPreset = id;
  if (id !== "propio") cfg.systemPrompt = PROMPT_PRESETS[id];
  saveCfg();
  paintPromptFields();
  emit("zoraq:config-updated", { config: getConfig() });
}

/* ---------------- Onboarding y modo sin API Key ---------------- */

const EXAMPLE_PROMPT = "Preséntate en una frase y dime tres cosas en las que puedes ayudarme hoy.";

function paintNoKeyCard() {
  const card = $("z-nokey-card");
  if (!card) return;
  const needs = providerNeedsKey() && !cfg.apiKey;
  card.hidden = !needs;
  if (!needs) return;
  const detail = $("z-nokey-detail");
  if (detail) {
    const name = PROVIDERS[cfg.provider]?.label || cfg.provider;
    detail.textContent = `${name} necesita una clave de API. Añádela en Ajustes o usa Ollama en tu equipo, sin clave.`;
  }
}

/* ---------------- Asistente inicial (zoraq-onboarding) ---------------- */

const onboardingState = {
  step: 0,
  mode: "dark",
  accent: "sky",
  lang: "auto",
  provider: "gemini",
  model: "gemini-3.5-flash-lite",
  endpoint: "",
  apiKey: "",
  autoStart: true,
  confirmCmds: false,
};

function isOnboarded() {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "true";
  } catch {
    return false;
  }
}

function markOnboarded() {
  try {
    localStorage.setItem(ONBOARDED_KEY, "true");
  } catch {
    /* sin almacenamiento */
  }
}

function applyOnboardingTheme() {
  const overlay = $("zo-overlay");
  if (!overlay) return;
  overlay.setAttribute("data-mode", onboardingState.mode === "light" ? "light" : "dark");
  overlay.setAttribute("data-accent", onboardingState.accent);
  overlay.querySelectorAll("#zo-mode-seg button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === onboardingState.mode);
  });
  overlay.querySelectorAll("#zo-swatches .zo-swatch").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.accent === onboardingState.accent);
  });
}

function paintOnboardingStep() {
  const overlay = $("zo-overlay");
  if (!overlay) return;
  const panes = Array.from(overlay.querySelectorAll(".zo-pane"));
  overlay.querySelectorAll(".zo-step-pill").forEach((pill, i) => {
    pill.classList.toggle("done", i < onboardingState.step);
    pill.classList.toggle("active", i === onboardingState.step);
  });
  panes.forEach((pane, i) => pane.classList.toggle("active", i === onboardingState.step));
  const last = onboardingState.step === panes.length - 1;
  $("zo-prev").disabled = onboardingState.step === 0;
  $("zo-next").style.display = last ? "none" : "inline-flex";
  $("zo-finish").style.display = last ? "inline-flex" : "none";
  const model = onboardingState.model || PROVIDERS[onboardingState.provider]?.model || "por defecto";
  $("zo-summary").textContent = `Proveedor: ${onboardingState.provider} · Modelo: ${model} · Tema: ${onboardingState.mode}/${onboardingState.accent}`;
}

function collectOnboardingState() {
  const langEl = $("zo-lang");
  if (langEl) onboardingState.lang = langEl.value;
  const modelEl = $("zo-model");
  if (modelEl) onboardingState.model = modelEl.value.trim();
  const endpointEl = $("zo-endpoint");
  if (endpointEl) onboardingState.endpoint = endpointEl.value.trim();
  const keyEl = $("zo-apikey");
  if (keyEl) onboardingState.apiKey = keyEl.value.trim();
  const autoEl = $("zo-autostart");
  if (autoEl) onboardingState.autoStart = autoEl.checked;
  const cmdsEl = $("zo-confirm-cmds");
  if (cmdsEl) onboardingState.confirmCmds = cmdsEl.checked;
}

function paintOnboardingProviderSelection() {
  const overlay = $("zo-overlay");
  if (!overlay) return;
  overlay.querySelectorAll("#zo-providers .zo-option").forEach((option) => {
    option.classList.toggle("selected", option.dataset.provider === onboardingState.provider);
  });
}

function fillOnboardingFromConfig() {
  const pid = PROVIDERS[cfg.provider] ? cfg.provider : "gemini";
  const base = PROVIDERS[pid];
  Object.assign(onboardingState, {
    step: 0,
    mode: cfg.mode === "light" ? "light" : "dark",
    accent: ACCENTS[cfg.accent] ? cfg.accent : "sky",
    lang: normalizeLang(cfg.lang || "auto"),
    provider: pid,
    model: cfg.model || base.model || "",
    endpoint: cfg.endpoint || base.endpoint || "",
    apiKey: pid === "ollama" ? "" : (cfg.apiKey || ""),
    autoStart: true,
    confirmCmds: !!(cfg.permApps && cfg.permVolume && cfg.permCapture && cfg.permCommands),
  });
  $("zo-lang").value = onboardingState.lang;
  $("zo-model").value = onboardingState.model;
  $("zo-endpoint").value = onboardingState.endpoint;
  const keyEl = $("zo-apikey");
  keyEl.value = onboardingState.apiKey;
  keyEl.type = "password";
  $("zo-toggle-key").textContent = "Ver";
  $("zo-autostart").checked = onboardingState.autoStart;
  $("zo-confirm-cmds").checked = onboardingState.confirmCmds;
  const testStatus = $("zo-test-status");
  testStatus.className = "zo-status";
  testStatus.textContent = pid === "ollama"
    ? "Ollama no requiere API Key; asegúrate de tener el servidor local activo."
    : "Puedes configurar esto ahora o cambiarlo luego en Ajustes.";
  paintOnboardingProviderSelection();
  applyOnboardingTheme();
  paintOnboardingStep();
}

async function openOnboarding() {
  if (!$("zo-overlay")) return;
  fillOnboardingFromConfig();
  $("zo-overlay").classList.add("open");
  setTimeout(() => $("zo-next")?.focus(), 40);
  try {
    const info = await desktop?.getLoginItem?.();
    if (info?.ok && onboardingState.step === 0) {
      onboardingState.autoStart = !!info.enabled;
      const autoEl = $("zo-autostart");
      if (autoEl) autoEl.checked = onboardingState.autoStart;
    }
  } catch {
    /* sin dato de inicio automático */
  }
}

function finishOnboarding(skipped = false) {
  collectOnboardingState();
  markOnboarded();
  $("zo-overlay")?.classList.remove("open");
  const detail = { skipped: !!skipped, config: { ...onboardingState } };
  try {
    window.dispatchEvent(new CustomEvent("zoraq:onboarding-complete", { detail }));
  } catch {
    /* sin eventos */
  }
}

async function handleOnboardingComplete(detail) {
  const conf = detail?.config && typeof detail.config === "object" ? detail.config : {};
  const skipped = !!detail?.skipped;
  markOnboarded();
  try {
    Promise.resolve(desktop?.onboardingComplete?.({ skipped })).catch(() => {});
  } catch {
    /* sin puente */
  }

  if (!skipped && Object.keys(conf).length) {
    const pid = PROVIDERS[conf.provider] ? conf.provider : cfg.provider;
    const base = PROVIDERS[pid] || PROVIDERS.gemini;
    cfg.mode = conf.mode === "light" ? "light" : "dark";
    if (ACCENTS[conf.accent]) {
      cfg.accent = conf.accent;
      cfg.accentColor = ACCENTS[conf.accent].color;
    }
    cfg.lang = normalizeLang(conf.lang);
    cfg.provider = pid;
    cfg.model = typeof conf.model === "string" ? conf.model.trim() : "";
    if (!cfg.model) cfg.model = base.model || "";
    cfg.endpoint = typeof conf.endpoint === "string" && conf.endpoint.trim()
      ? conf.endpoint.trim()
      : (base.endpoint || "");
    // La clave solo se guarda cifrada con providersSave (safeStorage), nunca en localStorage.
    cfg.apiKey = pid === "ollama" ? "" : String(conf.apiKey || "").trim();
    const allowSystem = !!conf.confirmCmds;
    cfg.permApps = allowSystem;
    cfg.permVolume = allowSystem;
    cfg.permCapture = allowSystem;
    cfg.permCommands = allowSystem;

    if (typeof conf.autoStart === "boolean") {
      try {
        await desktop?.setLoginItem?.(conf.autoStart);
      } catch (error) {
        logError("onboarding", error);
      }
    }

    fields.provider.value = pid;
    fields.model.value = cfg.model;
    fields.apiKey.value = cfg.apiKey;
    fields.endpoint.value = cfg.endpoint;
    fields.lang.value = cfg.lang;
    applyTheme();
    paintAppearanceControls();
    paintProviderFields();
    await saveSettings();
    emit("zoraq:config-updated", { config: getConfig() });
    showStatus("Configuración inicial guardada", 3500);
  } else if (skipped) {
    showStatus("Puedes configurar la IA en Ajustes o usar Ollama.", 4000);
  }

  // Abre/centra el dock y deja el chat listo.
  if (desktop?.openChat) desktop.openChat();
  else if (!panel.classList.contains("open")) openPanel("chat");
  if (activeView !== "chat") setView("chat");
  paintNoKeyCard();
  setTimeout(() => input.focus(), 80);
}

window.ZoraqOnboarding = {
  open: openOnboarding,
  close: () => $("zo-overlay")?.classList.remove("open"),
  setTestResult: (ok, msg) => {
    const testStatus = $("zo-test-status");
    if (!testStatus) return;
    testStatus.className = `zo-status ${ok ? "ok" : "warn"}`;
    testStatus.textContent = msg || (ok ? "Conexión correcta" : "No se pudo conectar");
  },
};

window.addEventListener("zoraq:onboarding-complete", (event) => {
  handleOnboardingComplete(event.detail).catch((error) => logError("onboarding", error));
});

window.addEventListener("zoraq:onboarding-test-api", async (event) => {
  const conf = event.detail?.config || {};
  const setResult = (ok, msg) => window.ZoraqOnboarding.setTestResult(ok, msg);
  const pid = PROVIDERS[conf.provider] ? conf.provider : "gemini";
  const key = pid === "ollama" ? "" : String(conf.apiKey || "").trim();
  const endpoint = String(conf.endpoint || "").trim() || PROVIDERS[pid].endpoint || "";
  if (pid !== "ollama" && !key) {
    lastTestInfo = { ok: false, label: "falta la clave de API" };
    setResult(false, "Falta la API Key para probar este proveedor.");
    return;
  }
  if (pid === "custom" && !endpoint) {
    lastTestInfo = { ok: false, label: "falta la URL base" };
    setResult(false, "Escribe la URL base del endpoint propio.");
    return;
  }
  if (!desktop?.listModels) {
    setResult(false, "La prueba de conexión solo funciona en la app de escritorio.");
    return;
  }
  try {
    const result = await desktop.listModels(key, endpoint, pid);
    if (result?.ok) {
      const count = Array.isArray(result.models) ? result.models.length : 0;
      lastTestInfo = { ok: true, label: count ? `correcta (${count} modelos)` : "correcta" };
      setResult(true, count ? `Conexión correcta · ${count} modelos` : "Conexión correcta");
    } else {
      lastTestInfo = { ok: false, label: "con error" };
      setResult(false, friendlyError(result?.error || "No se pudo conectar."));
    }
  } catch (error) {
    lastTestInfo = { ok: false, label: "con error" };
    setResult(false, friendlyError(error?.message || "No se pudo conectar."));
  }
});

function bindOnboardingEvents() {
  const overlay = $("zo-overlay");
  if (!overlay) return;
  overlay.querySelectorAll("#zo-mode-seg button").forEach((btn) => {
    btn.addEventListener("click", () => {
      onboardingState.mode = btn.dataset.mode === "light" ? "light" : "dark";
      applyOnboardingTheme();
      paintOnboardingStep();
    });
  });
  overlay.querySelectorAll("#zo-swatches .zo-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      onboardingState.accent = btn.dataset.accent;
      applyOnboardingTheme();
      paintOnboardingStep();
    });
  });
  overlay.querySelectorAll("#zo-providers .zo-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      onboardingState.provider = btn.dataset.provider;
      onboardingState.model = btn.dataset.model || "";
      onboardingState.endpoint = btn.dataset.endpoint || "";
      $("zo-model").value = onboardingState.model;
      $("zo-endpoint").value = onboardingState.endpoint;
      paintOnboardingProviderSelection();
      const testStatus = $("zo-test-status");
      testStatus.className = "zo-status";
      if (onboardingState.provider === "ollama") {
        testStatus.textContent = "Ollama no requiere API Key; asegúrate de tener el servidor local activo.";
      } else if (onboardingState.provider === "custom") {
        testStatus.textContent = "Escribe la URL base y tu API Key del endpoint propio.";
      } else {
        testStatus.textContent = "Introduce tu API Key o pulsa Siguiente para configurarla más tarde.";
      }
    });
  });
  $("zo-toggle-key").addEventListener("click", (event) => {
    const keyEl = $("zo-apikey");
    const hidden = keyEl.type === "password";
    keyEl.type = hidden ? "text" : "password";
    event.currentTarget.textContent = hidden ? "Ocultar" : "Ver";
  });
  $("zo-test-btn").addEventListener("click", () => {
    collectOnboardingState();
    const testStatus = $("zo-test-status");
    if (onboardingState.provider !== "ollama" && !onboardingState.apiKey) {
      testStatus.className = "zo-status warn";
      testStatus.textContent = "Falta la API Key para probar este proveedor.";
      return;
    }
    if (onboardingState.provider === "custom" && !onboardingState.endpoint) {
      testStatus.className = "zo-status warn";
      testStatus.textContent = "Escribe la URL base del endpoint propio.";
      return;
    }
    testStatus.className = "zo-status";
    testStatus.textContent = "Probando conexión...";
    try {
      window.dispatchEvent(new CustomEvent("zoraq:onboarding-test-api", { detail: { config: { ...onboardingState } } }));
    } catch {
      window.ZoraqOnboarding.setTestResult(false, "No se pudo iniciar la prueba.");
    }
  });
  $("zo-prev").addEventListener("click", () => {
    collectOnboardingState();
    if (onboardingState.step > 0) {
      onboardingState.step -= 1;
      paintOnboardingStep();
    }
  });
  $("zo-next").addEventListener("click", () => {
    collectOnboardingState();
    const paneCount = overlay.querySelectorAll(".zo-pane").length;
    if (onboardingState.step < paneCount - 1) {
      onboardingState.step += 1;
      paintOnboardingStep();
    }
  });
  $("zo-finish").addEventListener("click", () => finishOnboarding(false));
  $("zo-skip").addEventListener("click", () => finishOnboarding(true));
}

/* ---------------- Permisos y acciones del sistema ---------------- */

const PERM_KEYS = [
  { id: "apps", field: "permApps", label: "Abrir aplicaciones" },
  { id: "volume", field: "permVolume", label: "Cambiar volumen" },
  { id: "capture", field: "permCapture", label: "Capturas de pantalla" },
  { id: "commands", field: "permCommands", label: "Ejecutar comandos" },
];

function activePermissions() {
  return PERM_KEYS.filter((p) => !!cfg[p.field]);
}

function paintPermissions() {
  const map = { apps: fields.permApps, volume: fields.permVolume, capture: fields.permCapture, commands: fields.permCommands };
  for (const p of PERM_KEYS) {
    if (map[p.id]) map[p.id].checked = !!cfg[p.field];
  }
  const active = activePermissions();
  const status = $("z-perm-status");
  if (status) {
    status.textContent = active.length
      ? `Activas: ${active.map((p) => p.label.toLowerCase()).join(", ")}.`
      : "Activas: ninguna.";
  }
  const badge = $("z-perm-badge");
  if (badge) {
    badge.hidden = active.length === 0;
    badge.textContent = active.length === 1 ? "1 acción activa" : `${active.length} acciones activas`;
    badge.title = `Acciones del sistema activas: ${active.map((p) => p.label).join(", ")}. Piden confirmación.`;
  }
}

// Verbos de «abrir app» en castellano, valencià, inglés, francés, portugués y alemán.
const ACTION_VERBS =
  "abre|abrir|abra|obri|obrir|open|launch|lancer|lance|lancez|ouvre|ouvrir|start|inicia|iniciar|inicie|arranca|arrancar|lanza|lanzar|starte|offne|oeffne";

// Pasa a minúsculas sin acentos y quita cortesías: «por favor abre spotify»,
// «¿puedes abrir spotify?», «can you open spotify please».
function cleanActionText(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,;:]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^(oye|hey|zoraq|por favor|please|si us plau|s'il te plait|bitte)\s+/i, "")
    .replace(
      /^(puedes|puede|podrias|me puedes|me podrias|can you|could you|would you|will you|can u|pls|please|peux tu|pouvez vous|kannst du|podes|pode)\s+/i,
      "",
    )
    .replace(/\s+(por favor|please|si us plau|bitte|s'il te plait)$/i, "")
    .trim();
}

function parseSystemAction(raw) {
  const text = String(raw || "").trim();
  if (!text || text.length > 160) return null;
  const flat = cleanActionText(text);
  let m;
  if (
    (m = flat.match(
      new RegExp(
        `^(?:${ACTION_VERBS})\\s+(?:la\\s+|el\\s+|the\\s+|le\\s+|l'\\s*)?(?:app\\s+|aplicacion\\s+|application\\s+|appli\\s+)?([a-z0-9 ._+-]{2,40})$`,
      ),
    ))
  ) {
    const name = m[1]
      .trim()
      .replace(/\s+(?:app|aplicacion|application)$/i, "")
      .trim();
    if (!name) return null;
    return {
      kind: "apps",
      label: `Abrir «${name}»`,
      run: () => desktop.openAppByName(name),
    };
  }
  if (/^(silencia|silenciar|mute|quita el sonido|volume off)$/.test(flat)) {
    return { kind: "volume", label: "Silenciar el sonido", run: () => desktop.setVolume("mute") };
  }
  if (
    /^(sube|subir|aumenta|aumentar|mas|turn up|increase|raise) (el |the )?(volumen|sonido|volume|sound)$/.test(flat) ||
    flat === "volumen +" ||
    flat === "volumen arriba" ||
    flat === "volume up"
  ) {
    return { kind: "volume", label: "Subir el volumen", run: () => desktop.setVolume("up") };
  }
  if (
    /^(baja|bajar|reduce|reducir|menos|turn down|lower|decrease) (el |the )?(volumen|sonido|volume|sound)$/.test(flat) ||
    flat === "volumen -" ||
    flat === "volumen abajo" ||
    flat === "volume down"
  ) {
    return { kind: "volume", label: "Bajar el volumen", run: () => desktop.setVolume("down") };
  }
  if (
    /^(haz|hazme|toma|tomar|saca|sacar)?\s*(una\s+)?(captura|pantallazo|screenshot)( de pantalla| screen)?$/.test(flat) ||
    flat === "take a screenshot" ||
    flat === "take screenshot"
  ) {
    return {
      kind: "capture",
      label: "Hacer una captura de pantalla",
      run: async () => {
        const result = await desktop.captureScreen("full");
        if (!result?.ok) return { ok: false, error: result?.error || "No se pudo capturar la pantalla." };
        await addIncomingFiles([{ name: result.name || "captura.png", mimeType: result.mimeType || "image/png", data: result.data }]);
        return { ok: true };
      },
    };
  }
  if ((m = text.match(/^(?:ejecuta|ejecutar|comando|execute|run command|command)\s+(.+)$/i))) {
    const command = m[1].trim();
    if (command.length >= 2) {
      return {
        kind: "commands",
        label: `Ejecutar «${command.slice(0, 80)}»`,
        run: () => desktop.runCommand({ command, label: command }),
      };
    }
  }
  return null;
}

async function runSystemAction(action, text) {
  openPanel("chat");
  if (activeView !== "chat") setView("chat");
  emit("zoraq:send-message", { message: text, config: getConfig() });
  conversation.push({ role: "user", text });
  addMsgEl("user", text);
  input.value = "";
  autosize();

  const reply = (value) => {
    conversation.push({ role: "assistant", text: value });
    addMsgEl("assistant", value);
    saveHistory();
    setStatus(liveMode ? "En vivo" : "Listo");
    scrollToBottom();
    return value;
  };

  const perm = PERM_KEYS.find((p) => p.id === action.kind);
  if (!perm || !cfg[perm.field]) {
    showStatus("Acción desactivada en Ajustes.", 3500);
    return reply(`La acción «${action.label}» está desactivada. Actívala en Ajustes → Acciones del sistema; siempre pedirá confirmación.`);
  }

  const ok = await askConfirm(
    `¿${action.label}?`,
    "Esta acción del sistema se ejecuta una sola vez y solo si la confirmas ahora.",
    "Permitir",
  );
  if (!ok) return reply("Acción cancelada.");

  try {
    setStatus("Ejecutando…");
    const result = await action.run();
    if (result && result.ok === false) {
      if (result.cancelled) return reply("Acción cancelada.");
      return reply(`No se pudo completar: ${result.error || "error desconocido"}.`);
    }
    if (action.kind === "apps") return reply(`Listo: he abierto ${result?.name || "la aplicación"}.`);
    if (action.kind === "volume") return reply("Volumen cambiado.");
    if (action.kind === "capture") return reply("Captura lista y adjunta al mensaje. Escribe qué quieres que haga con ella.");
    if (action.kind === "commands") {
      const out = String(result?.output || "").trim();
      return reply(out ? `Comando ejecutado. Salida:\n${out.slice(0, 1500)}` : "Comando ejecutado.");
    }
    return reply("Hecho.");
  } catch (error) {
    logError("sistema", error);
    return reply(`No se pudo completar: ${error?.message || "error desconocido"}.`);
  }
}

/* ---------------- Ventanas emergentes ---------------- */

function askConfirm(title, detail, okLabel = "Permitir") {
  return new Promise((resolve) => {
    $("z-confirm-title").textContent = title;
    $("z-confirm-detail").textContent = detail;
    $("z-confirm-ok").textContent = okLabel;
    confirmResolve = resolve;
    $("z-confirm").hidden = false;
    setTimeout(() => $("z-confirm-cancel").focus(), 30);
  });
}

function resolveConfirm(value) {
  $("z-confirm").hidden = true;
  const resolve = confirmResolve;
  confirmResolve = null;
  if (resolve) resolve(!!value);
}

function closeTopOverlay() {
  if (!$("z-confirm").hidden) {
    resolveConfirm(false);
    return true;
  }
  if (!$("z-shortcuts").hidden) {
    $("z-shortcuts").hidden = true;
    return true;
  }
  return false;
}

function toggleShortcuts(force) {
  const el = $("z-shortcuts");
  const show = typeof force === "boolean" ? force : el.hidden;
  if (show && !panel.classList.contains("open")) openPanel("chat");
  el.hidden = !show;
}

/* ---------------- Búsqueda en el historial local ---------------- */

function applyHistorySearch() {
  const query = ($("z-history-search")?.value || "").trim().toLowerCase();
  const els = Array.from(messages.querySelectorAll(".z-msg"));
  const countEl = $("z-search-count");
  if (!query) {
    els.forEach((el) => { el.style.display = ""; });
    if (countEl) countEl.textContent = "";
    return;
  }
  let matches = 0;
  els.forEach((el) => {
    const hit = el.textContent.toLowerCase().includes(query);
    el.style.display = hit ? "" : "none";
    if (hit) matches += 1;
  });
  if (countEl) countEl.textContent = els.length ? `${matches} de ${els.length}` : "Sin mensajes";
}

function openHistorySearch() {
  openPanel("chat");
  if (activeView !== "chat") setView("chat");
  $("z-search-row").hidden = false;
  $("z-search-btn").classList.add("active");
  const searchInput = $("z-history-search");
  searchInput.focus();
  searchInput.select();
  applyHistorySearch();
}

function closeHistorySearch() {
  const row = $("z-search-row");
  if (!row) return;
  row.hidden = true;
  $("z-search-btn").classList.remove("active");
  const searchInput = $("z-history-search");
  if (searchInput) searchInput.value = "";
  applyHistorySearch();
}

/* ---------------- Exportar, importar y diagnóstico ---------------- */

function setSupportStatus(text) {
  const el = $("z-support-status");
  if (el) el.textContent = text;
}

function buildExportObject() {
  return {
    app: "Zoraq",
    type: "zoraq-config",
    version: 1,
    exportedAt: new Date().toISOString(),
    config: {
      mode: cfg.mode === "light" ? "light" : "dark",
      accent: cfg.accent,
      accentColor: cfg.accentColor,
      autoTts: !!cfg.autoTts,
      saveHistory: !!cfg.saveHistory,
      autoHideDock: !!cfg.autoHideDock,
      promptPreset: cfg.promptPreset,
      systemPrompt: cfg.systemPrompt,
      permApps: !!cfg.permApps,
      permVolume: !!cfg.permVolume,
      permCapture: !!cfg.permCapture,
      permCommands: !!cfg.permCommands,
      assistScreen: !!cfg.assistScreen,
      assistControl: !!cfg.assistControl,
      assistWeb: !!cfg.assistWeb,
      assistConfirm: !!cfg.assistConfirm,
      googleCalRead: !!cfg.googleCalRead,
      googleCalWrite: !!cfg.googleCalWrite,
      googleMailRead: !!cfg.googleMailRead,
      googleMailWrite: !!cfg.googleMailWrite,
      googleTasks: !!cfg.googleTasks,
      googleDrive: !!cfg.googleDrive,
      googleDocs: !!cfg.googleDocs,
      googleContacts: !!cfg.googleContacts,
    },
    provider: {
      id: cfg.provider,
      model: cfg.model,
      endpoint: cfg.endpoint,
      lang: cfg.lang,
      tone: cfg.tone,
      temperature: cfg.temperature,
    },
  };
}

async function exportConfig() {
  const payload = JSON.stringify(buildExportObject(), null, 2);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `zoraq-config-${stamp}.json`;
  if (desktop?.saveFile) {
    try {
      const result = await desktop.saveFile({
        name,
        content: payload,
        filters: [{ name: "JSON", extensions: ["json"] }],
      });
      if (result?.ok) setSupportStatus("Configuración exportada ✓ · sin API Keys");
      else if (result?.cancelled) setSupportStatus("Exportación cancelada.");
      else setSupportStatus("No se pudo exportar la configuración.");
    } catch (error) {
      logError("exportar", error);
      setSupportStatus("No se pudo exportar la configuración.");
    }
    return;
  }
  try {
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSupportStatus("Configuración exportada ✓ · sin API Keys");
  } catch {
    setSupportStatus("No se pudo exportar la configuración.");
  }
}

function sanitizeImportedConfig(raw) {
  const data = raw?.config && typeof raw.config === "object" ? raw.config : raw;
  const prov = raw?.provider && typeof raw.provider === "object" ? raw.provider : {};
  if (!data || typeof data !== "object") throw new Error("archivo no válido");
  const next = { ...cfg };
  if (data.mode === "light" || data.mode === "dark") next.mode = data.mode;
  if (typeof data.accent === "string" && ACCENTS[data.accent]) next.accent = data.accent;
  next.accentColor = ACCENTS[next.accent].color;
  for (const key of ["autoTts", "saveHistory", "autoHideDock", "permApps", "permVolume", "permCapture", "permCommands", "assistScreen", "assistControl", "assistWeb", "assistConfirm", "googleCalRead", "googleCalWrite", "googleMailRead", "googleMailWrite", "googleTasks", "googleDrive", "googleDocs", "googleContacts"]) {
    if (typeof data[key] === "boolean") next[key] = data[key];
  }
  if (PROMPT_PRESET_KEYS.includes(data.promptPreset)) next.promptPreset = data.promptPreset;
  if (typeof data.systemPrompt === "string" && data.systemPrompt.trim()) next.systemPrompt = data.systemPrompt.slice(0, 4000);
  next.provider = PROVIDERS[prov.id] ? prov.id : next.provider;
  if (typeof prov.model === "string") next.model = prov.model.slice(0, 120).trim();
  if (typeof prov.endpoint === "string" && /^https?:\/\//i.test(prov.endpoint.trim())) next.endpoint = prov.endpoint.trim().slice(0, 300);
  next.lang = normalizeLang(prov.lang);
  if (["directo", "tecnico", "creativo", "conciso"].includes(prov.tone)) next.tone = prov.tone;
  next.temperature = clampTemp(prov.temperature ?? next.temperature);
  return next;
}

async function importConfigFile(file) {
  try {
    const raw = JSON.parse(await file.text());
    if (raw?.type && raw.type !== "zoraq-config") throw new Error("no es un archivo de configuración de Zoraq");
    const next = sanitizeImportedConfig(raw);
    const imported = {
      provider: next.provider,
      model: next.model,
      endpoint: next.endpoint,
      lang: next.lang,
      tone: next.tone,
      temperature: next.temperature,
    };
    cfg = next;
    // La API Key nunca se importa: se conserva la guardada cifrada para ese proveedor.
    applyProviderToCfg(cfg.provider);
    cfg.model = imported.model;
    cfg.endpoint = imported.endpoint || PROVIDERS[cfg.provider].endpoint;
    cfg.lang = imported.lang;
    cfg.tone = imported.tone;
    cfg.temperature = imported.temperature;
    cfg.onboarded = true;
    saveCfg();
    applyTheme();
    paintAppearanceControls();
    paintProviderFields();
    desktop?.setDockAutoHide?.(!!cfg.autoHideDock);
    await saveSettings();
    setSupportStatus("Configuración importada ✓ · tus API Keys no cambian");
  } catch (error) {
    logError("importar", error);
    setSupportStatus(`No se pudo importar: ${error?.message || "archivo no válido"}.`);
  }
}

async function copyDiagnostics() {
  let version = "desconocida";
  let os = desktop?.platform || "desconocido";
  let arch = "";
  if (desktop?.appVersion) {
    try {
      const info = await desktop.appVersion();
      if (info?.ok) {
        version = info.version || version;
        os = info.platform || os;
        arch = info.arch || "";
      }
    } catch {
      /* sin versión */
    }
  }
  const active = activePermissions().map((p) => p.label.toLowerCase());
  const model = cfg.model || PROVIDERS[cfg.provider]?.model || "por defecto";
  const customEndpoint = !!cfg.endpoint && cfg.endpoint !== (PROVIDERS[cfg.provider]?.endpoint || "");
  const keyState = cfg.provider === "ollama" ? "no necesaria" : (cfg.apiKey ? "configurada" : "no configurada");
  let googleConnected = false;
  if (desktop?.googleStatus) {
    try {
      const gs = await desktop.googleStatus({ enabled: googleEnabledFlags() });
      googleConnected = !!(gs?.ok && gs.connected);
    } catch {
      /* sin dato */
    }
  }
  const gflags = googleEnabledFlags();
  const googleOn = Object.keys(GOOGLE_PERMISSION_LABELS)
    .filter((k) => gflags[k])
    .map((k) => GOOGLE_PERMISSION_LABELS[k]);
  const report = [
    "Zoraq · informe de diagnóstico",
    `Versión: ${version}`,
    `Sistema: ${os}${arch ? ` (${arch})` : ""}`,
    `Proveedor: ${cfg.provider}`,
    `Modelo: ${model}`,
    `API Key: ${keyState}`,
    `Endpoint propio: ${customEndpoint ? "sí" : "no"}`,
    `Última prueba de conexión: ${lastTestInfo.label}`,
    `Interfaz: ${cfg.mode} · acento ${cfg.accent}`,
    `Personalidad: ${cfg.promptPreset}`,
    `Acciones activas: ${active.length ? active.join(", ") : "ninguna"}`,
    `Google: ${googleConnected ? "conectado" : "desconectado"}`,
    `Permisos de Google activos: ${googleOn.length ? googleOn.join(", ") : "ninguno"}`,
    `Mensajes en el historial actual: ${conversation.filter((m) => m.text).length}`,
  ].join("\n");
  try {
    if (desktop?.writeClipboard) await desktop.writeClipboard(report);
    else await navigator.clipboard.writeText(report);
    setSupportStatus("Diagnóstico copiado ✓ · sin claves ni rutas");
  } catch {
    setSupportStatus("No se pudo copiar el diagnóstico.");
  }
}

/* ---------------- Apariencia: controles ---------------- */

function paintAppearanceControls() {
  document.querySelectorAll(".z-mode-opt").forEach((b) => b.classList.toggle("active", b.dataset.mode === cfg.mode));
  document.querySelectorAll(".z-swatch").forEach((b) => b.classList.toggle("active", b.dataset.accent === cfg.accent));
  paintIcon();
}

function paintIcon() {
  const icon = cfg.appIcon || "";
  const preview = $("z-icon-preview");
  if (preview) preview.src = icon || "logo.png";
  const clear = $("z-icon-clear");
  if (clear) clear.disabled = !icon;
  const logoImg = $("z-logo-img");
  const logoSvg = $("z-logo-svg");
  if (logoImg && logoSvg) {
    if (icon) {
      logoImg.src = icon;
      logoImg.hidden = false;
      logoSvg.style.display = "none";
    } else {
      logoImg.hidden = true;
      logoImg.removeAttribute("src");
      logoSvg.style.display = "";
    }
  }
  const favicon = document.querySelector('link[rel="icon"]');
  if (favicon) favicon.href = icon || "logo.png";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Esa imagen no se puede usar. Prueba con PNG, JPG o WebP."));
    img.src = src;
  });
}

async function makeAppIcon(file) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Elige una imagen PNG, JPG o WebP.");
  if (file.size > 10 * 1024 * 1024) throw new Error("La imagen es demasiado grande (máximo 10 MB).");
  const raw = await readFileAsDataUrl(file);
  const img = await loadImageElement(raw);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error("Esa imagen no se puede usar.");
  const size = 256;
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL("image/png");
}

function selectAccent(id) {
  if (!ACCENTS[id]) return;
  cfg.accent = id;
  cfg.accentColor = ACCENTS[id].color;
  saveCfg();
  applyTheme();
  paintAppearanceControls();
  emit("zoraq:config-updated", { config: getConfig() });
}

/* ---------------- Vistas ---------------- */

function setView(view) {
  const prev = activeView;
  activeView = view;
  document.querySelectorAll(".z-tab").forEach((t) => t.classList.toggle("active", t.dataset.view === view));
  document.querySelectorAll(".z-view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
  $("z-dock-live").classList.toggle("active", view === "live");
  $("z-dock-settings").classList.toggle("active", view === "settings");
  footer.classList.toggle("hidden", view === "settings");

  if (view === "live") {
    setStatus("En vivo");
    emit("zoraq:live-start", { config: getConfig() });
    startLive();
  } else {
    if (prev === "live" || liveMode) stopLive();
    setStatus(view === "settings" ? "Ajustes" : "Listo");
  }
  if (view === "settings") {
    paintProviderFields();
    refreshGoogleStatus();
  }
}

function openPanel(view = "chat") {
  panel.classList.add("open");
  if (view !== activeView) setView(view);
  else if (view === "live" && !liveMode) startLive();
  if (view === "chat") setTimeout(() => input.focus(), 40);
}

function closePanel() {
  if (streaming) assistantAbort = true;
  if (liveMode || recState !== "idle") stopLive();
  if (desktop?.closeChat) desktop.closeChat();
  else {
    panel.classList.remove("open");
    setStatus("Listo");
  }
}

function togglePanel(view) {
  if (panel.classList.contains("open") && activeView === view) closePanel();
  else openPanel(view);
}

/* ---------------- Mensajes e historial ---------------- */

function showWelcome(show) {
  welcome.style.display = show ? "flex" : "none";
  messages.style.display = show ? "none" : "flex";
}

function addMsgEl(role, text) {
  showWelcome(false);
  const div = document.createElement("div");
  div.className = `z-msg ${role}`;
  div.textContent = text;
  messages.appendChild(div);
  if (!$("z-search-row")?.hidden) applyHistorySearch();
  scrollToBottom();
  return div;
}

function saveHistory() {
  try {
    if (!cfg.saveHistory) {
      localStorage.removeItem(HIST_KEY);
      return;
    }
    const list = conversation
      .filter((m) => m.text)
      .map((m) => ({ role: m.role, text: m.text }));
    localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(-200)));
  } catch {
    /* historial demasiado grande: se ignora */
  }
}

function restoreHistory() {
  if (!cfg.saveHistory) return;
  try {
    const list = JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
    if (!Array.isArray(list) || !list.length) return;
    conversation = list
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
      .map((m) => ({ role: m.role, text: m.text }));
    for (const message of conversation) addMsgEl(message.role, message.text);
  } catch {
    conversation = [];
  }
}

/* ---------------- Archivos adjuntos ---------------- */

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(String(base64 || ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function downscale(dataUrl, maxSide, quality) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function prepareFile(file) {
  const name = file.name || "archivo";
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
  const isImage = file.type.startsWith("image/");
  const isText = file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(name);
  const ext = (name.match(/\.[^.]+$/) || [""])[0].toLowerCase();
  const rich = [".docx", ".xlsx", ".json", ".js", ".ts", ".py", ".html", ".css", ".sql", ".xml", ".yml", ".yaml", ".ps1", ".bat", ".sh", ".java", ".cs", ".cpp", ".c"];
  const needsExtract = rich.includes(ext);

  if (isImage) {
    const dataUrl = await readFileAsDataUrl(file);
    const shrunk = await downscale(dataUrl, 1600, 0.85);
    return {
      kind: "image",
      mimeType: "image/jpeg",
      name,
      data: shrunk.split(",")[1] ?? "",
      preview: shrunk,
    };
  }
  if (isPdf) {
    if (file.size > 14 * 1024 * 1024) throw new Error(`${name}: el PDF es muy grande (máximo 14 MB).`);
    const dataUrl = await readFileAsDataUrl(file);
    return { kind: "pdf", mimeType: "application/pdf", name, data: dataUrl.split(",")[1] ?? "" };
  }
  if (needsExtract && desktop?.extractFile) {
    if (file.size > 12 * 1024 * 1024) throw new Error(`${name}: el archivo es muy grande (máximo 12 MB).`);
    const dataUrl = await readFileAsDataUrl(file);
    const result = await desktop.extractFile({ name, data: dataUrl.split(",")[1] ?? "" });
    if (!result?.ok) throw new Error(`${name}: ${result?.error || "no se pudo leer."}`);
    const body = `Contenido de ${name}:\n\n${result.text}${result.truncated ? "\n\n[contenido recortado]" : ""}`;
    return { kind: "text", mimeType: "text/plain", name, data: bytesToBase64(new TextEncoder().encode(body)) };
  }
  if (isText) {
    if (file.size > 2 * 1024 * 1024) throw new Error(`${name}: el archivo de texto es muy grande (máximo 2 MB).`);
    const text = await file.text();
    return { kind: "text", mimeType: "text/plain", name, data: bytesToBase64(new TextEncoder().encode(text)) };
  }
  throw new Error(`${name}: no sé leer este tipo de archivo. Prueba con texto, código, PDF, imagen, .docx o .xlsx.`);
}

function renderAttachments() {
  attachmentsBox.innerHTML = "";
  pendingFiles.forEach((file, index) => {
    const chip = document.createElement("div");
    chip.className = "z-chip-file";
    if (file.kind === "image" && file.preview) {
      const img = document.createElement("img");
      img.src = file.preview;
      img.alt = "";
      img.style.width = "18px";
      img.style.height = "18px";
      img.style.borderRadius = "4px";
      img.style.objectFit = "cover";
      chip.append(img);
    }
    const name = document.createElement("span");
    name.textContent = file.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "✕";
    remove.title = "Quitar";
    remove.setAttribute("aria-label", "Quitar archivo");
    remove.addEventListener("click", () => {
      pendingFiles.splice(index, 1);
      renderAttachments();
    });
    chip.append(name, remove);
    attachmentsBox.append(chip);
  });
}

async function addFiles(fileList) {
  for (const file of fileList) {
    try {
      pendingFiles.push(await prepareFile(file));
    } catch (error) {
      showStatus(error.message || "No se pudo leer el archivo.", 4500);
    }
  }
  renderAttachments();
  input.focus();
}

async function addIncomingFiles(files) {
  const list = [];
  for (const item of files || []) {
    try {
      const bytes = base64ToBytes(item.data);
      list.push(new File([bytes], item.name || "archivo", { type: item.mimeType || "application/octet-stream" }));
    } catch {
      /* archivo ilegible: se ignora */
    }
  }
  if (list.length) await addFiles(list);
}

/* ---------------- Voz: texto a voz ---------------- */

function cleanForSpeech(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, ". ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "enlace")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "")
    .replace(/[*_#>|~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function browserSpeak(clean) {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      if (cfg.lang === "ca-val") u.lang = "ca";
      else if (cfg.lang && cfg.lang !== "auto") u.lang = cfg.lang;
      u.onend = resolve;
      u.onerror = resolve;
      window.speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}

async function speakAndWait(text) {
  const clean = cleanForSpeech(text);
  if (!clean) return;
  if (!desktop?.speak) {
    await browserSpeak(clean);
    return;
  }
  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (ttsDoneResolve === finish) ttsDoneResolve = null;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, Math.min(180000, 15000 + clean.length * 90));
    ttsDoneResolve = finish;
    Promise.resolve(desktop.speak({
      text: clean,
      voice: "",
      rate: 0,
      apiKey: cfg.apiKey,
      endpoint: cfg.endpoint || "",
      provider: cfg.provider || "gemini",
    }))
      .then((result) => {
        if (!result || result.ok === false) {
          if (result?.aborted) finish();
          else browserSpeak(clean).then(finish);
        }
      })
      .catch(() => {
        browserSpeak(clean).then(finish);
      });
  });
}

function speakText(text) {
  if (speaking) return;
  speaking = true;
  speakAndWait(text)
    .catch(() => {})
    .finally(() => {
      speaking = false;
    });
}

if (desktop?.onTtsDone) {
  desktop.onTtsDone(() => {
    if (ttsDoneResolve) ttsDoneResolve();
  });
}

/* ---------------- Voz: micrófono y transcripción ---------------- */

function micProblem() {
  if ((cfg.provider || "gemini") === "ollama") return "Ollama no transcribe voz. Elige Gemini o ChatGPT en Ajustes.";
  if (providerNeedsKey() && !cfg.apiKey) return "Añade tu clave de API en Ajustes para dictar.";
  return "";
}

function captureAudio({ vad = false, maxMs = 20000, noSpeechMs = 7000 } = {}) {
  return new Promise((resolve, reject) => {
    (async () => {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        reject(new Error("No puedo usar el micrófono. Revisa el permiso del sistema."));
        return;
      }
      let recorder;
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        reject(new Error("No se pudo iniciar la grabación."));
        return;
      }
      const chunks = [];
      let settled = false;
      let vadTimer = null;
      let ctx = null;
      let spoke = false;
      let quietStart = 0;
      let lastSpeechAt = Date.now();
      let stopped = false;

      const cleanup = () => {
        if (vadTimer) clearInterval(vadTimer);
        vadTimer = null;
        stream.getTracks().forEach((track) => track.stop());
        if (ctx) {
          try {
            ctx.close();
          } catch {
            /* ya cerrado */
          }
        }
        ctx = null;
        if (recCtl && recCtl.stop === stop) recCtl = null;
      };

      const finish = (cancelled) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (cancelled || !chunks.length) resolve({ cancelled: true, spoke });
        else resolve({ cancelled: false, spoke, blob: new Blob(chunks, { type: chunks[0].type || "audio/webm" }) });
      };

      const stop = () => {
        if (settled || stopped) return;
        stopped = true;
        try {
          if (recorder.state !== "inactive") recorder.stop();
          else finish(false);
        } catch {
          finish(false);
        }
      };

      recCtl = {
        stop,
        cancel: () => {
          if (settled) return;
          stopped = true;
          try {
            recorder.onstop = () => finish(true);
            if (recorder.state !== "inactive") recorder.stop();
            else finish(true);
          } catch {
            finish(true);
          }
        },
      };

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => finish(false);
      recorder.onerror = () => finish(false);

      try {
        recorder.start();
      } catch {
        recCtl = null;
        cleanup();
        reject(new Error("No se pudo iniciar la grabación."));
        return;
      }

      if (vad) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          try {
            ctx = new AudioCtx();
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 1024;
            source.connect(analyser);
            const data = new Float32Array(analyser.fftSize);
            const started = Date.now();
            let frames = 0;
            vadTimer = setInterval(() => {
              if (settled) return;
              analyser.getFloatTimeDomainData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
              const rms = Math.sqrt(sum / data.length);
              const now = Date.now();
              if (rms > 0.04) {
                frames += 1;
                if (frames >= 4) {
                  spoke = true;
                  lastSpeechAt = now;
                  quietStart = 0;
                }
              } else {
                frames = 0;
                if (spoke && rms < 0.02) {
                  if (!quietStart) quietStart = now;
                  if (now - quietStart > 900) stop();
                }
              }
              if (now - started > maxMs) stop();
              else if (!spoke && now - started > noSpeechMs) stop();
              else if (spoke && now - lastSpeechAt > 12000) stop();
            }, 100);
          } catch {
            /* sin VAD: manda el tiempo máximo */
          }
        }
      }
    })();
  });
}

async function blobToWav(blob) {
  const buffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const context = new AudioCtx({ sampleRate: 16000 });
  try {
    const decoded = await context.decodeAudioData(buffer.slice(0));
    const samples = decoded.getChannelData(0);
    if (!samples || !samples.length) throw new Error("La grabación salió vacía.");
    const wav = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(wav);
    const writeText = (offset, value) => {
      for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
    };
    writeText(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true);
    view.setUint32(28, 16000 * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, samples.length * 2, true);
    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const sample = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
    return new Blob([wav], { type: "audio/wav" });
  } finally {
    try {
      await context.close();
    } catch {
      /* ya cerrado */
    }
  }
}

function isNoiseText(text) {
  const raw = String(text || "").trim();
  if (!raw) return true;
  if (/^<.*>$/.test(raw)) return true;
  if (/^[[(].*[\])]$/.test(raw)) return true;
  if (!/[a-záéíóúüñ]/i.test(raw)) return true;
  const flat = raw.toLowerCase().replace(/[^a-z0-9áéíóúüñ]/g, "");
  if (flat.length < 3) return true;
  return /^(noise|ruido|silencio|silencioambiente|musica|aplausos|inaudible|unintelligible|subtitulos)$/.test(flat);
}

async function transcribeBlob(blob) {
  try {
    const wav = await blobToWav(blob);
    const base64 = bytesToBase64(new Uint8Array(await wav.arrayBuffer()));
    const result = await desktop.transcribe({
      apiKey: cfg.apiKey,
      model: cfg.model || PROVIDERS[cfg.provider]?.model || "gemini-3.5-flash-lite",
      endpoint: cfg.endpoint || "",
      provider: cfg.provider || "gemini",
      data: base64,
      mimeType: "audio/wav",
      language: "castellano, valenciano (catalán) e inglés",
    });
    if (!result?.ok) throw new Error(result?.error || "No se pudo transcribir.");
    const text = String(result.text || "").replace(/\s+/g, " ").trim();
    return isNoiseText(text) ? "" : text;
  } catch (error) {
    logError("voz", error);
    showStatus(friendlyError(error?.message || "No se pudo transcribir."), 4500);
    return "";
  }
}

async function toggleDictation() {
  if (recState === "recording") {
    recCtl?.stop();
    return;
  }
  if (recState === "transcribing" || streaming) return;
  if (!desktop) {
    showStatus("El dictado solo funciona en la app de escritorio.", 4000);
    return;
  }
  const problem = micProblem();
  if (problem) {
    showStatus(problem, 5000);
    openPanel("settings");
    return;
  }
  if (!panel.classList.contains("open")) openPanel("chat");
  if (activeView !== "chat") setView("chat");

  recState = "recording";
  micBtn.classList.add("listening");
  setStatus("Escuchando…");
  const res = await captureAudio({ vad: false });
  micBtn.classList.remove("listening");
  if (res.cancelled) {
    recState = "idle";
    setStatus("Listo");
    return;
  }
  recState = "transcribing";
  setStatus("Pasando a texto…");
  const text = await transcribeBlob(res.blob);
  recState = "idle";
  if (!text) {
    showStatus("No te he entendido. Prueba otra vez.", 3000);
    return;
  }
  input.value = `${input.value.trim()} ${text}`.trim();
  autosize();
  await sendMessage();
}

function autosize() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 100)}px`;
}

/* ---------------- Modo Live ---------------- */

function updateLiveText(text) {
  if (liveText) liveText.textContent = text;
}

function setLiveTranscript(text) {
  if (liveTranscript) liveTranscript.textContent = text || "";
}

async function startLive() {
  if (liveMode) return;
  if (!desktop) {
    updateLiveText("El modo Live solo funciona en la app de escritorio.");
    return;
  }
  const problem = micProblem();
  if (problem) {
    updateLiveText(problem);
    setStatus("Ajustes");
    return;
  }
  liveMode = true;
  liveLastSpeech = Date.now();
  const token = ++liveToken;
  setStatus("En vivo");
  setLiveTranscript("");
  updateLiveText("Te escucho…");
  liveLoop(token);
}

function stopLive() {
  liveMode = false;
  liveToken += 1;
  assistantAbort = true;
  if (recState === "recording") {
    try {
      recCtl?.cancel();
    } catch {
      /* ya detenido */
    }
    recState = "idle";
    micBtn.classList.remove("listening");
  }
  if (desktop?.stopSpeaking) {
    try {
      Promise.resolve(desktop.stopSpeaking()).catch(() => {});
    } catch {
      /* sin voz */
    }
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* sin voz del navegador */
    }
  }
  if (ttsDoneResolve) ttsDoneResolve();
  if (!liveMode && statusEl.textContent === "En vivo") setStatus("Listo");
}

async function liveLoop(token) {
  while (liveMode && token === liveToken) {
    if (streaming || liveBusy) {
      await sleep(200);
      continue;
    }
    updateLiveText("Te escucho…");
    let res;
    recState = "recording";
    try {
      res = await captureAudio({ vad: true, maxMs: 20000, noSpeechMs: 7000 });
    } catch (error) {
      recState = "idle";
      if (!liveMode || token !== liveToken) break;
      updateLiveText(error?.message || "No puedo usar el micrófono.");
      await sleep(2500);
      continue;
    }
    recState = "idle";
    if (!liveMode || token !== liveToken) break;
    if (res.cancelled) continue;
    if (!res.spoke) {
      if (Date.now() - liveLastSpeech > 60000) {
        setView("chat");
        showStatus("Live cerrado por silencio.", 4000);
        break;
      }
      continue;
    }
    liveLastSpeech = Date.now();
    liveBusy = true;
    updateLiveText("Pensando…");
    const text = await transcribeBlob(res.blob);
    if (!liveMode || token !== liveToken) {
      liveBusy = false;
      break;
    }
    if (!text) {
      liveBusy = false;
      updateLiveText("No te he oído · te escucho");
      await sleep(300);
      continue;
    }
    liveLastSpeech = Date.now();
    setLiveTranscript(`Tú: ${text}`);
    const reply = await sendMessage(text, { fromLive: true });
    liveBusy = false;
    if (!liveMode || token !== liveToken) break;
    if (reply) {
      updateLiveText("Hablando…");
      await speakAndWait(reply);
    }
    if (!liveMode || token !== liveToken) break;
    updateLiveText("Te escucho…");
  }
}

/* ---------------- Chat ---------------- */

function buildPayloadMessages() {
  return conversation
    .filter((m) => m.text || (m.attachments ?? []).length || m.screenNote)
    .map((m) => {
      const text = `${m.text || ""}${m.screenNote ? (m.text ? "\n\n" : "") + m.screenNote : ""}`;
      return {
        role: m.role,
        text,
        attachments: (m.attachments ?? []).map((a) => ({
          kind: a.kind || (String(a.mimeType || "").startsWith("image/") ? "image" : "text"),
          name: a.name || "",
          mimeType: a.mimeType,
          data: a.data,
        })),
      };
    });
}

function runChat(payload, handlers) {
  if (!desktop?.startChat) return Promise.reject(new Error("Abre Zoraq como aplicación para hablar con la IA."));
  return new Promise((resolve, reject) => {
    desktop
      .startChat(payload, {
        onChunk: (text, reason) => {
          if (text) handlers.onText?.(text);
          if (reason) handlers.onFinish?.(reason);
        },
        onError: (message) => reject(new Error(message || "Error de la IA.")),
        onEnd: (aborted) => {
          if (aborted) {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          } else {
            resolve();
          }
        },
      })
      .catch((error) => reject(error));
  });
}

function friendlyError(message) {
  const text = String(message || "");
  if (/api key not valid|api key expired|api key invalid|invalid api key|api_key_invalid|clave no válida|invalid.*key|permission denied|\b403\b/i.test(text)) {
    return "La clave de API no es válida. Revísala en Ajustes.";
  }
  if (/falta (la|tu) clave|missing|no.*api key/i.test(text) && /clave|key/i.test(text)) {
    return "Falta tu clave de API. Añádela en Ajustes.";
  }
  if (/quota|resource_exhausted|\b429\b|exceeded|rate limit/i.test(text)) {
    return "Has llegado al límite gratuito de la IA. Espera un minuto o usa otra clave.";
  }
  if (/fetch failed|no se pudo conectar|network|internet|enotfound|econn|socket|timeout|timed out/i.test(text)) {
    return "Sin conexión. Revisa tu internet y prueba otra vez.";
  }
  if (/\b503\b|overloaded|unavailable|internal/i.test(text)) {
    return "La IA está ocupada ahora mismo. Prueba en unos segundos.";
  }
  return text || "No se pudo obtener respuesta.";
}

function finishReasonMessage(reason) {
  const value = String(reason || "").toUpperCase();
  if (["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(value)) {
    return "La IA bloqueó esta respuesta por sus filtros de seguridad. Prueba a reformular el mensaje.";
  }
  if (value === "RECITATION") {
    return "La IA prefirió no repetir ese contenido literal. Pide que lo explique con otras palabras.";
  }
  return "La IA terminó sin devolver texto. Prueba a reformular el mensaje.";
}

/* ---------------- Asistente del equipo: pantalla, ratón, teclado e internet ---------------- */

const ASSIST_MAX_BATCHES = 6;
const ASSIST_MAX_ACTIONS = 10;
const CONTROL_ACTIONS = ["mover", "clic", "arrastrar", "scroll", "tecla", "escribir", "abrir_url"];

const ACTION_ALIASES = {
  captura: "captura",
  screenshot: "captura",
  view: "captura",
  mirar: "captura",
  mover: "mover",
  move: "mover",
  mouse_move: "mover",
  clic: "clic",
  click: "clic",
  arrastrar: "arrastrar",
  drag: "arrastrar",
  scroll: "scroll",
  desplazar: "scroll",
  tecla: "tecla",
  teclas: "tecla",
  key: "tecla",
  keys: "tecla",
  hotkey: "tecla",
  press: "tecla",
  escribir: "escribir",
  type: "escribir",
  write: "escribir",
  text: "escribir",
  esperar: "esperar",
  wait: "esperar",
  sleep: "esperar",
  buscar: "buscar",
  search: "buscar",
  web_search: "buscar",
  leer_pagina: "leer_pagina",
  read_page: "leer_pagina",
  fetch: "leer_pagina",
  abrir_url: "abrir_url",
  open_url: "abrir_url",
  open: "abrir_url",
  calendar_list_events: "calendar_list_events",
  calendar_list: "calendar_list_events",
  listar_eventos: "calendar_list_events",
  calendar_create_event: "calendar_create_event",
  crear_evento: "calendar_create_event",
  calendar_update_event: "calendar_update_event",
  editar_evento: "calendar_update_event",
  calendar_delete_event: "calendar_delete_event",
  borrar_evento: "calendar_delete_event",
  gmail_search_emails: "gmail_search_emails",
  buscar_correos: "gmail_search_emails",
  gmail_read_email: "gmail_read_email",
  leer_correo: "gmail_read_email",
  gmail_create_draft: "gmail_create_draft",
  crear_borrador: "gmail_create_draft",
  gmail_send_email: "gmail_send_email",
  enviar_correo: "gmail_send_email",
  tasks_list: "tasks_list",
  listar_tareas: "tasks_list",
  tasks_create: "tasks_create",
  crear_tarea: "tasks_create",
  tasks_complete: "tasks_complete",
  completar_tarea: "tasks_complete",
  drive_search_files: "drive_search_files",
  buscar_archivos: "drive_search_files",
  drive_read_file: "drive_read_file",
  leer_archivo: "drive_read_file",
  docs_create_note: "docs_create_note",
  crear_nota: "docs_create_note",
  contacts_search: "contacts_search",
  buscar_contacto: "contacts_search",
};

/* ---------------- Google Workspace: permisos y estado ---------------- */

const GOOGLE_PERMISSION_LABELS = {
  calendarRead: "Leer calendario",
  calendarWrite: "Crear y editar eventos",
  mailRead: "Leer correos",
  mailWrite: "Redactar borradores y enviar correos",
  tasks: "Google Tasks",
  drive: "Google Drive",
  docs: "Crear notas en Google Docs",
  contacts: "Buscar contactos",
};

const GOOGLE_ACTION_PERMISSION = {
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

// Crear, editar, enviar o borrar en Google siempre pide confirmación.
const GOOGLE_WRITE_ACTIONS = [
  "calendar_create_event",
  "calendar_update_event",
  "calendar_delete_event",
  "gmail_create_draft",
  "gmail_send_email",
  "tasks_create",
  "tasks_complete",
  "docs_create_note",
];

function googleEnabledFlags() {
  return {
    calendarRead: !!cfg.googleCalRead,
    calendarWrite: !!cfg.googleCalWrite,
    mailRead: !!cfg.googleMailRead,
    mailWrite: !!cfg.googleMailWrite,
    tasks: !!cfg.googleTasks,
    drive: !!cfg.googleDrive,
    docs: !!cfg.googleDocs,
    contacts: !!cfg.googleContacts,
  };
}

function assistantAbilities() {
  const flags = googleEnabledFlags();
  return {
    screen: !!cfg.assistScreen,
    control: !!cfg.assistControl,
    web: !!cfg.assistWeb,
    google: Object.values(flags).some(Boolean),
  };
}

function assistantRules() {
  const a = assistantAbilities();
  if (!a.screen && !a.control && !a.web && !a.google) return "";
  const lines = [
    "",
    "",
    "## Asistente del equipo",
    "Puedes actuar en el ordenador de la persona cuando te lo pida. Para actuar, responde SOLO con un bloque de código JSON así (sin texto alrededor):",
    "```json",
    '{"acciones":[...]}',
    "```",
    "Acciones disponibles:",
  ];
  if (a.screen) lines.push('- {"accion":"captura"} — mirar la pantalla actual.');
  if (a.control) {
    lines.push('- {"accion":"mover","x":100,"y":200} — mover el ratón.');
    lines.push('- {"accion":"clic","x":100,"y":200,"boton":"izquierdo","veces":1} — hacer clic. boton: izquierdo, derecho o central. veces: 1 o 2.');
    lines.push('- {"accion":"arrastrar","x1":100,"y1":200,"x2":300,"y2":200} — arrastrar de un punto a otro.');
    lines.push('- {"accion":"scroll","x":500,"y":400,"notas":-5} — desplazar la rueda (positivo sube, negativo baja; cada nota es un salto).');
    lines.push('- {"accion":"tecla","teclas":["ctrl","c"]} — pulsar una tecla o combinación (enter, esc, tab, alt, f5, flechas…).');
    lines.push('- {"accion":"escribir","texto":"hola"} — escribir texto donde esté el cursor.');
  }
  if (a.web) {
    lines.push('- {"accion":"buscar","consulta":"..."} — buscar en internet y recibir los resultados.');
    lines.push('- {"accion":"leer_pagina","url":"https://..."} — leer el texto de una página web.');
    lines.push('- {"accion":"abrir_url","url":"https://..."} — abrir una página en el navegador.');
  }
  const g = googleEnabledFlags();
  const googleLines = [];
  if (g.calendarRead) {
    googleLines.push('- {"accion":"calendar_list_events","cuando":"hoy"} — ver eventos de Google Calendar. cuando: hoy, manana o semana; o usa "desde" y "hasta" (AAAA-MM-DD).');
  }
  if (g.calendarWrite) {
    googleLines.push('- {"accion":"calendar_create_event","titulo":"...","inicio":"2026-01-15T10:00","fin":"2026-01-15T11:00","descripcion":"...","ubicacion":"...","invitados":["ana@ejemplo.com"]} — crear evento. inicio y fin: AAAA-MM-DDTHH:MM (o AAAA-MM-DD con "todo_el_dia":true).');
    googleLines.push('- {"accion":"calendar_update_event","id":"...","titulo":"...","inicio":"...","fin":"..."} — cambiar un evento. Si no tienes el id, usa "buscar".');
    googleLines.push('- {"accion":"calendar_delete_event","id":"..."} — borrar un evento. Si no tienes el id, usa "buscar" o "titulo".');
  }
  if (g.mailRead) {
    googleLines.push('- {"accion":"gmail_search_emails","consulta":"from:ana asunto:factura"} — buscar correos en Gmail. Devuelve id, remitente, asunto y fecha.');
    googleLines.push('- {"accion":"gmail_read_email","id":"..."} — leer el texto de un correo por su id.');
  }
  if (g.mailWrite) {
    googleLines.push('- {"accion":"gmail_create_draft","para":"ana@ejemplo.com","asunto":"...","cuerpo":"..."} — crear un borrador (no se envía). Acepta "cc" y "cco".');
    googleLines.push('- {"accion":"gmail_send_email","para":"ana@ejemplo.com","asunto":"...","cuerpo":"..."} — enviar un correo. Acepta "cc" y "cco".');
  }
  if (g.tasks) {
    googleLines.push('- {"accion":"tasks_list","lista":"...","fecha":"AAAA-MM-DD"} — ver tareas pendientes (lista y fecha opcionales).');
    googleLines.push('- {"accion":"tasks_create","titulo":"...","notas":"...","fecha":"AAAA-MM-DD","lista":"..."} — crear una tarea (fecha y lista opcionales).');
    googleLines.push('- {"accion":"tasks_complete","id":"..."} — completar una tarea. Si no tienes el id, usa "titulo".');
  }
  if (g.drive) {
    googleLines.push('- {"accion":"drive_search_files","consulta":"presupuesto","tipo":"pdf"} — buscar archivos en Google Drive. tipo: pdf, doc, sheet, slides, texto (opcional).');
    googleLines.push('- {"accion":"drive_read_file","id":"..."} — leer el texto de un Google Doc, una Hoja (CSV) o un archivo de texto de Drive. Si no tienes el id, usa "consulta" con el nombre.');
  }
  if (g.docs) {
    googleLines.push('- {"accion":"docs_create_note","titulo":"...","contenido":"..."} — guardar una respuesta, resumen o nota como Google Doc nuevo en Drive.');
  }
  if (g.contacts) {
    googleLines.push('- {"accion":"contacts_search","consulta":"Ana"} — buscar contactos y obtener su correo electrónico.');
  }
  if (googleLines.length) {
    lines.push("", "Google Workspace (solo estas acciones están activas):", ...googleLines);
    lines.push("Para correos o invitados, si no tienes la dirección exacta, búscala antes con contacts_search. Usa los ids que devuelven las acciones para leer, actualizar, completar o borrar. Fechas y horas en formato ISO (AAAA-MM-DD o AAAA-MM-DDTHH:MM). Puedes encadenar acciones de Google con otras de pantalla, ratón o internet en el mismo plan.");
  }
  lines.push('- {"accion":"esperar","ms":800} — esperar un momento (máximo 5000 ms).');
  lines.push("");
  if (a.screen) {
    lines.push(
      "Cuando puedes ver la pantalla, se te adjunta una captura actual. Las coordenadas de las acciones se miden en píxeles de la última captura que recibiste (el mensaje indica su ancho y alto). La propia ventana de Zoraq puede aparecer en la captura: ignórala.",
    );
  } else {
    lines.push(
      "No puedes ver la pantalla ahora mismo: no inventes coordenadas. Si hace falta ver o hacer clic, pide a la persona que active «Ver mi pantalla» en Ajustes → Asistente del equipo.",
    );
  }
  lines.push(
    "Usa el ratón y el teclado solo cuando la persona te pida una tarea en el equipo. Mira la pantalla antes de pulsar a ciegas. Después de cada bloque JSON recibirás el resultado de las acciones y, si puedes ver la pantalla, una captura nueva. Puedes encadenar bloques (máximo 6). Cuando termines, responde en texto normal, sin JSON, breve y claro, diciendo qué has hecho o qué has visto.",
  );
  lines.push(
    "Si la persona solo conversa o pregunta algo, responde directamente en texto normal sin usar el formato JSON. Si una acción falla o no está permitida, no la repitas a ciegas: explica el problema. Si la persona te pide que busques algo en internet y solo necesitas información, usa tus herramientas o la acción buscar.",
  );
  return `\n\n${lines.join("\n")}`;
}

function normalizeAgentAction(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = String(raw.accion ?? raw.action ?? raw.tipo ?? raw.type ?? "")
    .trim()
    .toLowerCase();
  const kind = ACTION_ALIASES[name] || name;
  if (!kind) return null;
  const num = (value) => {
    if (value === undefined || value === null || value === "") return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  };
  const action = { accion: kind };
  const x = num(raw.x);
  const y = num(raw.y);
  if (x !== undefined) action.x = x;
  if (y !== undefined) action.y = y;
  if (kind === "clic") {
    const button = String(raw.boton ?? raw.button ?? "izquierdo").toLowerCase();
    action.boton = /derech|right/.test(button) ? "derecho" : /central|middle/.test(button) ? "central" : "izquierdo";
    action.veces = (num(raw.veces ?? raw.times ?? raw.count) ?? (raw.doble ? 2 : 1)) >= 2 ? 2 : 1;
  }
  if (kind === "arrastrar") {
    action.x1 = num(raw.x1 ?? raw.fromX ?? raw.x);
    action.y1 = num(raw.y1 ?? raw.fromY ?? raw.y);
    action.x2 = num(raw.x2 ?? raw.toX);
    action.y2 = num(raw.y2 ?? raw.toY);
  }
  if (kind === "scroll") {
    action.notas = num(raw.notas ?? raw.notches ?? raw.amount ?? raw.delta) ?? -5;
  }
  if (kind === "tecla") {
    let keys = raw.teclas ?? raw.keys ?? raw.key ?? raw.combo ?? [];
    if (typeof keys === "string") keys = keys.split(/[+,]/);
    if (!Array.isArray(keys)) keys = [keys];
    action.teclas = keys
      .map((k) => String(k ?? "").trim())
      .filter(Boolean)
      .slice(0, 6);
  }
  if (kind === "escribir") {
    action.texto = String(raw.texto ?? raw.text ?? raw.content ?? "").slice(0, 4000);
  }
  if (kind === "esperar") {
    action.ms = Math.max(100, Math.min(5000, num(raw.ms) ?? 600));
  }
  if (kind === "buscar") {
    action.consulta = String(raw.consulta ?? raw.query ?? raw.q ?? "").slice(0, 300);
  }
  if (kind === "leer_pagina" || kind === "abrir_url") {
    action.url = String(raw.url ?? raw.href ?? raw.enlace ?? "")
      .trim()
      .slice(0, 2000);
  }
  if (kind === "calendar_list_events") {
    const cuando = String(raw.cuando ?? raw.when ?? raw.rango ?? "").trim().toLowerCase();
    if (cuando) action.cuando = cuando.slice(0, 20);
    const desde = String(raw.desde ?? raw.from ?? raw.start ?? "").trim().slice(0, 10);
    const hasta = String(raw.hasta ?? raw.to ?? raw.end ?? "").trim().slice(0, 10);
    if (desde) action.desde = desde;
    if (hasta) action.hasta = hasta;
    const max = num(raw.max ?? raw.limite ?? raw.limit);
    if (max) action.max = max;
  } else if (kind.startsWith("calendar_")) {
    const id = String(raw.id ?? raw.evento_id ?? raw.eventId ?? "").trim().slice(0, 300);
    if (id) action.id = id;
    const buscar = String(raw.buscar ?? raw.consulta ?? raw.query ?? "").trim().slice(0, 200);
    if (buscar) action.buscar = buscar;
    const titulo = String(raw.titulo ?? raw.title ?? raw.summary ?? "").trim().slice(0, 300);
    if (titulo) action.titulo = titulo;
    const inicio = String(raw.inicio ?? raw.start ?? raw.fecha ?? "").trim().slice(0, 40);
    if (inicio) action.inicio = inicio;
    const fin = String(raw.fin ?? raw.end ?? raw.hasta ?? "").trim().slice(0, 40);
    if (fin) action.fin = fin;
    if (raw.todo_el_dia !== undefined || raw.allDay !== undefined) {
      action.todo_el_dia = !!(raw.todo_el_dia ?? raw.allDay);
    }
    if (raw.descripcion !== undefined || raw.description !== undefined) {
      action.descripcion = String(raw.descripcion ?? raw.description ?? "").slice(0, 5000);
    }
    if (raw.ubicacion !== undefined || raw.location !== undefined) {
      action.ubicacion = String(raw.ubicacion ?? raw.location ?? "").slice(0, 300);
    }
    let invitados = raw.invitados ?? raw.attendees ?? raw.invitar;
    if (typeof invitados === "string") invitados = invitados.split(/[;,]/);
    if (Array.isArray(invitados)) {
      action.invitados = invitados
        .map((v) => String(v ?? "").trim())
        .filter(Boolean)
        .slice(0, 20);
    }
  } else if (kind.startsWith("gmail_")) {
    if (kind === "gmail_search_emails") {
      action.consulta = String(raw.consulta ?? raw.query ?? raw.q ?? raw.buscar ?? "").trim().slice(0, 300);
      const max = num(raw.max ?? raw.limite ?? raw.limit);
      if (max) action.max = max;
    } else if (kind === "gmail_read_email") {
      action.id = String(raw.id ?? raw.mensaje_id ?? raw.messageId ?? "").trim().slice(0, 300);
    } else {
      action.para = String(raw.para ?? raw.to ?? raw.destinatario ?? "").trim().slice(0, 500);
      action.asunto = String(raw.asunto ?? raw.subject ?? "").trim().slice(0, 300);
      action.cuerpo = String(raw.cuerpo ?? raw.body ?? raw.texto ?? raw.contenido ?? "").slice(0, 40000);
      const cc = String(raw.cc ?? "").trim().slice(0, 500);
      if (cc) action.cc = cc;
      const cco = String(raw.cco ?? raw.bcc ?? "").trim().slice(0, 500);
      if (cco) action.cco = cco;
    }
  } else if (kind.startsWith("tasks_")) {
    const lista = String(raw.lista ?? raw.list ?? raw.tasklist ?? "").trim().slice(0, 120);
    if (lista) action.lista = lista;
    if (kind === "tasks_list") {
      const fecha = String(raw.fecha ?? raw.date ?? raw.due ?? "").trim().slice(0, 10);
      if (fecha) action.fecha = fecha;
      const max = num(raw.max ?? raw.limite ?? raw.limit);
      if (max) action.max = max;
    } else if (kind === "tasks_create") {
      action.titulo = String(raw.titulo ?? raw.title ?? raw.tarea ?? "").trim().slice(0, 300);
      const notas = String(raw.notas ?? raw.notes ?? raw.descripcion ?? "").trim().slice(0, 2000);
      if (notas) action.notas = notas;
      const fecha = String(raw.fecha ?? raw.due ?? raw.date ?? "").trim().slice(0, 10);
      if (fecha) action.fecha = fecha;
    } else {
      const id = String(raw.id ?? raw.tarea_id ?? raw.taskId ?? "").trim().slice(0, 300);
      if (id) action.id = id;
      const titulo = String(raw.titulo ?? raw.title ?? raw.buscar ?? raw.consulta ?? "").trim().slice(0, 300);
      if (titulo) action.titulo = titulo;
    }
  } else if (kind === "drive_search_files") {
    action.consulta = String(raw.consulta ?? raw.query ?? raw.q ?? raw.nombre ?? raw.name ?? "").trim().slice(0, 200);
    const tipo = String(raw.tipo ?? raw.type ?? raw.tipo_archivo ?? "").trim().slice(0, 40);
    if (tipo) action.tipo = tipo;
    const max = num(raw.max ?? raw.limite ?? raw.limit);
    if (max) action.max = max;
  } else if (kind === "drive_read_file") {
    const id = String(raw.id ?? raw.fileId ?? raw.archivo_id ?? "").trim().slice(0, 300);
    if (id) action.id = id;
    const consulta = String(raw.consulta ?? raw.nombre ?? raw.name ?? raw.query ?? "").trim().slice(0, 200);
    if (consulta) action.consulta = consulta;
    const tipo = String(raw.tipo ?? raw.type ?? "").trim().slice(0, 40);
    if (tipo) action.tipo = tipo;
  } else if (kind === "docs_create_note") {
    action.titulo = String(raw.titulo ?? raw.title ?? raw.nombre ?? "").trim().slice(0, 300) || "Nota de Zoraq";
    action.contenido = String(raw.contenido ?? raw.texto ?? raw.content ?? raw.text ?? "").slice(0, 100000);
  } else if (kind === "contacts_search") {
    action.consulta = String(raw.consulta ?? raw.query ?? raw.q ?? raw.nombre ?? raw.name ?? raw.email ?? "").trim().slice(0, 200);
  }
  return action;
}

function parseAgentPlan(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  const blocks = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match;
  while ((match = fence.exec(text))) blocks.push(match[1].trim());
  if (text.startsWith("{") || text.startsWith("[")) blocks.push(text);
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first >= 0 && last > first) blocks.push(text.slice(first, last + 1));
  for (const candidate of blocks) {
    let parsed;
    try {
      parsed = JSON.parse(candidate);
    } catch {
      continue;
    }
    const list = Array.isArray(parsed?.acciones)
      ? parsed.acciones
      : Array.isArray(parsed?.actions)
        ? parsed.actions
        : Array.isArray(parsed)
          ? parsed
          : null;
    if (!list || !list.length) continue;
    const actions = list
      .map(normalizeAgentAction)
      .filter(Boolean)
      .slice(0, ASSIST_MAX_ACTIONS);
    if (!actions.length) continue;
    let say = text;
    for (const part of text.match(/```(?:json)?\s*[\s\S]*?```/gi) ?? []) say = say.replace(part, "");
    say = say
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    if (say.startsWith("{") || say.startsWith("[")) say = "";
    return { actions, say };
  }
  return null;
}

function describeAction(a) {
  const n = (v) => Math.round(Number(v) || 0);
  switch (a.accion) {
    case "captura":
      return "Mirar la pantalla";
    case "mover":
      return `Mover el ratón a (${n(a.x)}, ${n(a.y)})`;
    case "clic":
      return `${a.veces >= 2 ? "Doble clic" : "Clic"} ${a.boton === "derecho" ? "derecho " : a.boton === "central" ? "central " : ""}en (${n(a.x)}, ${n(a.y)})`;
    case "arrastrar":
      return `Arrastrar de (${n(a.x1)}, ${n(a.y1)}) a (${n(a.x2)}, ${n(a.y2)})`;
    case "scroll":
      return `Desplazar ${Number(a.notas) > 0 ? "hacia arriba" : "hacia abajo"}`;
    case "tecla":
      return `Pulsar ${(a.teclas || []).join("+") || "una tecla"}`;
    case "escribir": {
      const text = String(a.texto || "");
      return `Escribir «${text.length > 40 ? `${text.slice(0, 40)}…` : text}»`;
    }
    case "esperar":
      return `Esperar ${a.ms || 600} ms`;
    case "buscar":
      return `Buscar en internet «${String(a.consulta || "").slice(0, 60)}»`;
    case "leer_pagina":
      return `Leer la página ${String(a.url || "").slice(0, 80)}`;
    case "abrir_url":
      return `Abrir ${String(a.url || "").slice(0, 80)} en el navegador`;
    case "calendar_list_events":
      return `Mirar Google Calendar (${a.cuando || a.desde || "hoy"})`;
    case "calendar_create_event":
      return `Crear evento «${String(a.titulo || "").slice(0, 50)}» en Google Calendar`;
    case "calendar_update_event":
      return `Editar evento de Google Calendar${a.titulo ? ` «${String(a.titulo).slice(0, 40)}»` : ""}`;
    case "calendar_delete_event":
      return `Borrar evento de Google Calendar${a.titulo ? ` «${String(a.titulo).slice(0, 40)}»` : ""}`;
    case "gmail_search_emails":
      return `Buscar en Gmail «${String(a.consulta || "").slice(0, 60)}»`;
    case "gmail_read_email":
      return "Leer un correo de Gmail";
    case "gmail_create_draft":
      return `Crear borrador${a.para ? ` para ${String(a.para).slice(0, 40)}` : ""}`;
    case "gmail_send_email":
      return `Enviar correo${a.para ? ` a ${String(a.para).slice(0, 40)}` : ""}`;
    case "tasks_list":
      return "Ver tareas de Google Tasks";
    case "tasks_create":
      return `Crear tarea «${String(a.titulo || "").slice(0, 50)}»`;
    case "tasks_complete":
      return `Completar tarea${a.titulo ? ` «${String(a.titulo).slice(0, 40)}»` : ""}`;
    case "drive_search_files":
      return `Buscar en Drive «${String(a.consulta || "").slice(0, 60)}»`;
    case "drive_read_file":
      return `Leer archivo de Drive${a.consulta ? ` «${String(a.consulta).slice(0, 40)}»` : ""}`;
    case "docs_create_note":
      return `Crear nota «${String(a.titulo || "").slice(0, 50)}» en Google Docs`;
    case "contacts_search":
      return `Buscar contacto «${String(a.consulta || "").slice(0, 40)}»`;
    default:
      return a.accion;
  }
}

async function assistantScreenshot() {
  const shot = await desktop.assistantScreenshot();
  if (!shot?.ok || !shot.data) throw new Error(shot?.error || "No se pudo capturar la pantalla.");
  assistantImage = { width: shot.width, height: shot.height };
  return shot;
}

function shotAttachment(shot) {
  return { kind: "image", mimeType: shot.mimeType || "image/jpeg", data: shot.data, name: "", liveScreen: true };
}

function screenNote(shot) {
  let cursor = "";
  const sx = shot.screenWidth && shot.width ? shot.width / shot.screenWidth : 1;
  const sy = shot.screenHeight && shot.height ? shot.height / shot.screenHeight : 1;
  if (shot.cursor) cursor = ` El cursor está en (${Math.round(shot.cursor.x * sx)}, ${Math.round(shot.cursor.y * sy)}).`;
  return `[Captura de pantalla actual: ${shot.width} × ${shot.height} px. Las coordenadas de las acciones se miden en esta imagen.${cursor}]`;
}

async function runAgentActions(actions, turnState) {
  const notes = [];
  const abilities = assistantAbilities();
  const googleWrites = actions.filter((action) => GOOGLE_WRITE_ACTIONS.includes(action.accion));
  if (googleWrites.length && !turnState.googleConfirmed) {
    const list = googleWrites.slice(0, 5).map(describeAction).join("; ");
    const extra = googleWrites.length > 5 ? ` y ${googleWrites.length - 5} más` : "";
    desktop?.bringToFront?.();
    const ok = await askConfirm(
      "¿Permitir que Zoraq haga cambios en Google?",
      `${list}${extra}. Puedes parar en cualquier momento con Esc.`,
      "Permitir",
    );
    if (!ok) return { denied: true, notes };
    turnState.googleConfirmed = true;
  }
  const control = actions.filter((action) => CONTROL_ACTIONS.includes(action.accion));
  if (control.length && cfg.assistConfirm && !turnState.confirmed) {
    const list = control.slice(0, 5).map(describeAction).join("; ");
    const extra = control.length > 5 ? ` y ${control.length - 5} más` : "";
    desktop?.bringToFront?.();
    const ok = await askConfirm(
      "¿Permitir que Zoraq actúe en tu equipo?",
      `${list}${extra}. Puedes parar en cualquier momento con Esc.`,
      "Permitir",
    );
    if (!ok) return { denied: true, notes };
    turnState.confirmed = true;
  }

  for (const action of actions) {
    if (assistantAbort) {
      notes.push("La persona detuvo la tarea.");
      break;
    }
    const kind = action.accion;
    try {
      if (kind === "captura") {
        if (!abilities.screen) {
          notes.push("Ver la pantalla está desactivado en Ajustes.");
          continue;
        }
        const shot = await assistantScreenshot();
        notes.push(`Captura tomada (${shot.width} × ${shot.height} px).`);
      } else if (kind === "esperar") {
        await sleep(action.ms || 600);
        notes.push(`Esperado ${action.ms || 600} ms.`);
      } else if (kind === "buscar") {
        if (!abilities.web) {
          notes.push("Buscar en internet está desactivado en Ajustes.");
          continue;
        }
        if (!action.consulta) {
          notes.push("Falta la consulta de búsqueda.");
          continue;
        }
        setStatus("Buscando en internet…");
        const result = await desktop.webSearch(action.consulta);
        if (!result?.ok) notes.push(`La búsqueda falló: ${result?.error || "error"}.`);
        else {
          const rows = result.results.map((r, i) => `${i + 1}. ${r.title}\n${r.url}\n${r.snippet || ""}`);
          notes.push(`Resultados de «${action.consulta}»:\n${rows.join("\n")}`);
        }
      } else if (kind === "leer_pagina") {
        if (!abilities.web) {
          notes.push("Buscar en internet está desactivado en Ajustes.");
          continue;
        }
        if (!action.url) {
          notes.push("Falta la URL.");
          continue;
        }
        setStatus("Leyendo la página…");
        const result = await desktop.webPage(action.url);
        if (!result?.ok) notes.push(`No se pudo leer la página: ${result?.error || "error"}.`);
        else notes.push(`Texto de ${result.url}:\n${String(result.text || "").slice(0, 6000)}`);
      } else if (kind === "abrir_url") {
        if (!abilities.web) {
          notes.push("Buscar en internet está desactivado en Ajustes.");
          continue;
        }
        if (!/^https?:\/\//i.test(action.url || "")) {
          notes.push("URL no válida: debe empezar por http:// o https://.");
          continue;
        }
        desktop.openExternal(action.url);
        await sleep(600);
        notes.push(`Abierta ${action.url} en el navegador.`);
      } else if (Object.prototype.hasOwnProperty.call(GOOGLE_ACTION_PERMISSION, kind)) {
        const permission = GOOGLE_ACTION_PERMISSION[kind];
        const flags = googleEnabledFlags();
        if (!flags[permission]) {
          notes.push(`«${GOOGLE_PERMISSION_LABELS[permission]}» está desactivado en Ajustes → Integraciones → Google.`);
          continue;
        }
        setStatus(`${describeAction(action)}…`);
        const result = await desktop.assistantGoogle?.({ action, enabled: flags });
        if (!result) {
          notes.push("Google no está disponible en esta versión de la app.");
          continue;
        }
        if (result.ok) notes.push(result.text || "Hecho.");
        else notes.push(`${describeAction(action)}: falló (${result.error || "error"}).`);
      } else if (["mover", "clic", "arrastrar", "scroll", "tecla", "escribir"].includes(kind)) {
        if (!abilities.control) {
          notes.push("Usar el ratón y el teclado está desactivado en Ajustes.");
          continue;
        }
        if (kind === "escribir" && !action.texto) {
          notes.push("No hay texto que escribir.");
          continue;
        }
        if (kind === "tecla" && !(action.teclas || []).length) {
          notes.push("Faltan las teclas.");
          continue;
        }
        setStatus(`${describeAction(action)}…`);
        const result = await desktop.assistantAct({ action, image: assistantImage });
        if (result?.ok) notes.push(`${describeAction(action)}: hecho.`);
        else notes.push(`${describeAction(action)}: falló (${result?.error || "error"}).`);
        await sleep(150);
      } else {
        notes.push(`Acción desconocida: ${kind}.`);
      }
    } catch (error) {
      notes.push(`${describeAction(action)}: error (${error?.message || "desconocido"}).`);
    }
  }
  return { denied: false, notes };
}

/* Un turno de modelo: recibe texto en streaming y lo pinta en una burbuja nueva. */
async function streamModelTurn(payload) {
  let full = "";
  let finishReason = "";
  let failure = "";
  let el = null;
  let paintTimer = null;
  let lastPaint = 0;
  const paint = () => {
    paintTimer = null;
    if (!el) {
      typing.classList.remove("show");
      el = addMsgEl("assistant", "");
    }
    lastPaint = performance.now();
    el.textContent = full;
    scrollToBottom();
  };
  const schedulePaint = () => {
    if (paintTimer) return;
    const wait = Math.max(0, 70 - (performance.now() - lastPaint));
    paintTimer = setTimeout(paint, wait);
  };
  try {
    await runChat(payload, {
      onText: (chunk) => {
        full += chunk;
        schedulePaint();
      },
      onFinish: (reason) => {
        if (reason) finishReason = reason;
      },
    });
  } catch (error) {
    if (error?.name !== "AbortError") failure = error?.message || "No se pudo obtener respuesta.";
  } finally {
    if (paintTimer) clearTimeout(paintTimer);
    paintTimer = null;
  }
  typing.classList.remove("show");
  return { full: full.trim(), finishReason, failure, el };
}

async function sendMessage(textOverride, options = {}) {
  if (streaming) return "";
  if ($("zo-overlay")?.classList.contains("open")) {
    showStatus("Completa o pulsa Omitir en la configuración inicial.", 4000);
    return "";
  }
  const text = String(textOverride ?? input.value).trim();
  if (!text && pendingFiles.length === 0) return "";

  if (!options.fromLive && desktop && pendingFiles.length === 0) {
    const action = parseSystemAction(text);
    if (action) return runSystemAction(action, text);
  }

  if (providerNeedsKey() && !cfg.apiKey) {
    showStatus("Conecta una IA para empezar.", 4500);
    if (!options.fromLive) {
      openPanel("chat");
      if (activeView !== "chat") setView("chat");
      paintNoKeyCard();
      const card = $("z-nokey-card");
      if (card) {
        card.classList.remove("attention");
        void card.offsetWidth;
        card.classList.add("attention");
      }
    }
    return "";
  }

  if (!options.fromLive && activeView !== "chat") openPanel("chat");

  emit("zoraq:send-message", { message: text, config: getConfig() });

  const attachments = pendingFiles.map((file) => ({ ...file }));
  const userMessage = { role: "user", text, attachments };
  conversation.push(userMessage);
  const label = text || `📎 ${attachments.map((a) => a.name).join(", ")}`;
  addMsgEl("user", label);

  input.value = "";
  pendingFiles = [];
  renderAttachments();
  autosize();

  streaming = true;
  assistantAbort = false;
  setStatus(liveMode ? "En vivo" : "Pensando...");
  typing.classList.add("show");
  scrollToBottom();

  const abilities = assistantAbilities();
  const toolsOn = abilities.screen || abilities.control || abilities.web || abilities.google;
  if (abilities.screen && desktop?.assistantScreenshot) {
    try {
      const shot = await assistantScreenshot();
      userMessage.attachments.push(shotAttachment(shot));
      userMessage.screenNote = screenNote(shot);
    } catch (error) {
      logError("pantalla", error);
    }
  }

  const hidden = [];
  const turnState = { confirmed: false };
  let finalText = "";
  let finalEl = null;
  let finishReason = "";
  let failure = "";

  try {
    for (let request = 0; request <= ASSIST_MAX_BATCHES; request++) {
      if (request === ASSIST_MAX_BATCHES) {
        const forced = {
          role: "user",
          text: "Responde ahora en texto normal, sin JSON, resumiendo lo que has hecho y lo que has visto.",
        };
        hidden.push(forced);
        conversation.push(forced);
      }
      const payload = {
        apiKey: cfg.apiKey,
        model: cfg.model || PROVIDERS[cfg.provider]?.model || "gemini-3.5-flash-lite",
        system: `${cfg.systemPrompt || PROMPT_PRESETS.identidad}${TONE_RULES[cfg.tone] || ""}${langRule(cfg.lang)}${toolsOn ? assistantRules() : ""}`,
        temperature: cfg.temperature,
        endpoint: cfg.endpoint || "",
        provider: cfg.provider || "gemini",
        messages: buildPayloadMessages(),
        webSearch: !!cfg.assistWeb && (cfg.provider || "gemini") === "gemini",
      };

      const turn = await streamModelTurn(payload);

      if (turn.failure && !turn.full) {
        failure = turn.failure;
        finalEl = turn.el;
        break;
      }
      if (!turn.full) {
        finishReason = turn.finishReason;
        finalEl = turn.el;
        break;
      }

      const plan = toolsOn && request < ASSIST_MAX_BATCHES ? parseAgentPlan(turn.full) : null;
      if (!plan) {
        if (request === ASSIST_MAX_BATCHES && toolsOn) {
          const latePlan = parseAgentPlan(turn.full);
          finalText = latePlan ? latePlan.say || "He hecho varios pasos. Pídeme que siga si falta algo." : turn.full;
        } else {
          finalText = turn.full;
        }
        finalEl = turn.el;
        break;
      }

      // Es un paso de acción: se quita la burbuja con el JSON y se apunta la acción.
      if (turn.el) turn.el.remove();
      if (assistantAbort) {
        finalText = "Detenido.";
        break;
      }
      if (plan.say) addMsgEl("note", plan.say);
      addMsgEl("note", `⚙︎ ${plan.actions.map(describeAction).join(" · ")}`);

      const assistantHidden = { role: "assistant", text: turn.full };
      const userHidden = { role: "user", text: "" };
      hidden.push(assistantHidden, userHidden);
      conversation.push(assistantHidden, userHidden);

      setStatus(liveMode ? "En vivo" : "Ejecutando…");
      const result = await runAgentActions(plan.actions, turnState);
      if (result.denied) {
        finalText = "Permiso denegado. No hice ningún cambio.";
        break;
      }

      let outcome = result.notes.length ? result.notes.join("\n") : "Hecho.";
      if (assistantAbort) {
        userHidden.text = `Resultado de las acciones:\n${outcome}`;
        finalText = "Detenido.";
        break;
      }
      if (abilities.screen && desktop?.assistantScreenshot) {
        try {
          const shot = await assistantScreenshot();
          userHidden.attachments = [shotAttachment(shot)];
          userHidden.screenNote = screenNote(shot);
          outcome += "\nCaptura nueva tomada.";
        } catch (error) {
          outcome += "\nNo se pudo tomar una captura nueva.";
          logError("pantalla", error);
        }
      }
      userHidden.text = `Resultado de las acciones:\n${outcome}`;
      setStatus(liveMode ? "En vivo" : "Pensando...");
    }
  } catch (error) {
    failure = error?.message || "No se pudo obtener respuesta.";
    logError("asistente", error);
  } finally {
    streaming = false;
    // Las capturas y los mensajes internos solo valen para este turno.
    userMessage.attachments = userMessage.attachments.filter((a) => !a.liveScreen);
    delete userMessage.screenNote;
    conversation = conversation.filter((message) => !hidden.includes(message));
    for (const message of conversation) {
      if (Array.isArray(message.attachments)) {
        message.attachments = message.attachments.filter((a) => !a.liveScreen);
      }
    }
  }

  typing.classList.remove("show");

  if (finalText) {
    const assistantMessage = { role: "assistant", text: finalText };
    conversation.push(assistantMessage);
    if (finalEl) finalEl.textContent = finalText;
    else addMsgEl("assistant", finalText);
    scrollToBottom();
    setStatus(liveMode ? "En vivo" : "Listo");
    saveHistory();
    emit("zoraq:reply", { text: finalText });
    if (cfg.autoTts && !options.fromLive) speakText(finalText);
    return finalText;
  }

  const message = failure ? friendlyError(failure) : finishReason ? finishReasonMessage(finishReason) : "(Sin respuesta)";
  if (finalEl) finalEl.textContent = `⚠︎ ${message}`;
  else addMsgEl("assistant", `⚠︎ ${message}`);
  setStatus(liveMode ? "En vivo" : "Listo");
  saveHistory();
  return "";
}

function newChat() {
  if (liveMode) setView("chat");
  closeHistorySearch();
  conversation = [];
  messages.innerHTML = "";
  typing.classList.remove("show");
  pendingFiles = [];
  renderAttachments();
  try {
    localStorage.removeItem(HIST_KEY);
  } catch {
    /* sin almacenamiento */
  }
  showWelcome(true);
  setView("chat");
  emit("zoraq:new-chat");
  input.focus();
}

/* ---------------- Guardar y restablecer ajustes ---------------- */

function readFieldsIntoConfig() {
  cfg.provider = fields.provider.value;
  cfg.model = fields.model.value.trim();
  cfg.apiKey = fields.apiKey.value.trim();
  cfg.endpoint = fields.endpoint.value.trim();
  cfg.lang = fields.lang.value;
  cfg.tone = fields.tone.value;
  cfg.temperature = clampTemp(fields.temp.value);
  cfg.autoTts = fields.tts.checked;
  cfg.saveHistory = fields.history.checked;
  cfg.autoHideDock = fields.autohide.checked;
  cfg.promptPreset = PROMPT_PRESET_KEYS.includes(fields.promptPreset.value) ? fields.promptPreset.value : "identidad";
  cfg.systemPrompt = fields.systemPrompt.value.trim() || PROMPT_PRESETS.identidad;
  cfg.permApps = fields.permApps.checked;
  cfg.permVolume = fields.permVolume.checked;
  cfg.permCapture = fields.permCapture.checked;
  cfg.permCommands = fields.permCommands.checked;
  cfg.assistScreen = fields.assistScreen.checked;
  cfg.assistControl = fields.assistControl.checked;
  cfg.assistWeb = fields.assistWeb.checked;
  cfg.assistConfirm = fields.assistConfirm.checked;
  cfg.googleCalRead = fields.googleCalRead.checked;
  cfg.googleCalWrite = fields.googleCalWrite.checked;
  cfg.googleMailRead = fields.googleMailRead.checked;
  cfg.googleMailWrite = fields.googleMailWrite.checked;
  cfg.googleTasks = fields.googleTasks.checked;
  cfg.googleDrive = fields.googleDrive.checked;
  cfg.googleDocs = fields.googleDocs.checked;
  cfg.googleContacts = fields.googleContacts.checked;
}

async function saveSettings() {
  readFieldsIntoConfig();
  saveCfg();

  // Proveedores: se guardan cifrados con el almacén del sistema.
  const store = providerStore || freshProviderStore();
  store.active = cfg.provider;
  store.providers[cfg.provider] = {
    ...(store.providers[cfg.provider] || {}),
    apiKey: cfg.apiKey,
    endpoint: cfg.endpoint || PROVIDERS[cfg.provider].endpoint,
    model: cfg.model,
    temperature: cfg.temperature,
    tone: cfg.tone,
    lang: cfg.lang,
  };
  if (desktop?.providersSave) {
    try {
      const result = await desktop.providersSave(store);
      if (result?.ok && result.providers) {
        providerStore = { version: 1, active: result.active || store.active, providers: result.providers };
      }
    } catch (error) {
      logError("proveedores", error);
    }
  }

  try {
    localStorage.setItem(CLAP_KEY, fields.claps.checked ? "on" : "off");
  } catch {
    /* sin almacenamiento */
  }
  desktop?.setDockAutoHide?.(!!cfg.autoHideDock);
  if (!cfg.saveHistory) {
    try {
      localStorage.removeItem(HIST_KEY);
    } catch {
      /* sin almacenamiento */
    }
  } else {
    saveHistory();
  }
  applyTheme();
  paintProviderFields();
  savedText.textContent = "Guardado ✓";
  setTimeout(() => {
    savedText.textContent = "Guardado en local";
  }, 1800);
  emit("zoraq:config-updated", { config: getConfig() });
}

async function resetSettings() {
  cfg = { ...DEFAULTS, onboarded: true };
  providerStore = freshProviderStore();
  saveCfg();
  if (desktop?.providersSave) {
    try {
      const result = await desktop.providersSave(providerStore);
      if (result?.ok && result.providers) {
        providerStore = { version: 1, active: result.active || "gemini", providers: result.providers };
      }
    } catch (error) {
      logError("proveedores", error);
    }
  }
  applyProviderToCfg("gemini");
  try {
    localStorage.removeItem(HIST_KEY);
    localStorage.setItem(CLAP_KEY, "on");
  } catch {
    /* sin almacenamiento */
  }
  desktop?.setDockAutoHide?.(false);
  messages.innerHTML = "";
  conversation = [];
  showWelcome(true);
  applyTheme();
  paintAppearanceControls();
  paintProviderFields();
  closeHistorySearch();
  setSupportStatus("");
  savedText.textContent = "Restablecido";
  emit("zoraq:config-updated", { config: getConfig() });
  refreshGoogleStatus();
}

/* ---------------- API pública y comandos del dock ---------------- */

function getConfig() {
  return { ...cfg };
}

function loadSelectedText(text) {
  openPanel("chat");
  input.value = String(text ?? "");
  autosize();
  input.focus();
}

function handleDesktopAction(action) {
  if (!action) return;
  if (!booted) {
    earlyActions.push(action);
    return;
  }
  if (typeof action === "string") {
    if (action === "voice") {
      openPanel("chat");
      toggleDictation();
    }
    else if (action === "new") newChat();
    else if (action === "live") openPanel("live");
    else if (action === "quick" || action === "chat") openPanel("chat");
    return;
  }
  if (typeof action !== "object") return;
  if (action.type === "settings") openPanel("settings");
  else if (action.type === "live") openPanel("live");
  else if (action.type === "voice") {
    openPanel("chat");
    toggleDictation();
  } else if (action.type === "new") newChat();
  else if (action.type === "files") addIncomingFiles(action.files);
  else if (action.type === "attach" && action.file) addIncomingFiles([action.file]);
  else if (action.type === "text") loadSelectedText(action.text);
  else if (action.type === "quick") openPanel("chat");
}

if (desktop?.onCommand) {
  desktop.onCommand((action) => {
    try {
      handleDesktopAction(action);
    } catch (error) {
      logError("app", error);
    }
  });
}

window.Zoraq = {
  open: (mode = "chat") => openPanel(["live", "settings"].includes(mode) ? mode : "chat"),
  close: closePanel,
  setStatus: (text) => setStatus(String(text ?? "Listo")),
  setTyping: (on) => typing.classList.toggle("show", !!on),
  setLiveText: (text) => updateLiveText(String(text ?? "")),
  getConfig,
  exportData: () => buildExportObject(),
  reply: (text) => {
    typing.classList.remove("show");
    const value = String(text ?? "");
    conversation.push({ role: "assistant", text: value });
    addMsgEl("assistant", value);
    saveHistory();
    setStatus(liveMode ? "En vivo" : "Listo");
    if (cfg.autoTts) speakText(value);
    emit("zoraq:reply", { text: value });
  },
  note: (text) => addMsgEl("note", String(text ?? "")),
};

/* ---------------- Eventos de la interfaz ---------------- */

$("z-dock-chat").addEventListener("click", () => togglePanel("chat"));
$("z-dock-live").addEventListener("click", () => togglePanel("live"));
$("z-dock-settings").addEventListener("click", () => togglePanel("settings"));
$("z-close").addEventListener("click", closePanel);
$("z-live-stop").addEventListener("click", () => setView("chat"));
$("z-new-chat").addEventListener("click", newChat);
document.querySelectorAll(".z-tab").forEach((tab) => {
  tab.addEventListener("click", () => setView(tab.dataset.view));
});

document.querySelectorAll(".z-mode-opt").forEach((btn) => {
  btn.addEventListener("click", () => {
    cfg.mode = btn.dataset.mode === "light" ? "light" : "dark";
    saveCfg();
    applyTheme();
    paintAppearanceControls();
    emit("zoraq:config-updated", { config: getConfig() });
  });
});

document.querySelectorAll(".z-swatch").forEach((btn) => {
  btn.addEventListener("click", () => selectAccent(btn.dataset.accent));
});

$("z-icon-choose").addEventListener("click", () => $("z-icon-input").click());
$("z-icon-input").addEventListener("change", async () => {
  const file = $("z-icon-input").files?.[0];
  if (!file) return;
  try {
    cfg.appIcon = await makeAppIcon(file);
    saveCfg();
    paintIcon();
    syncAppearanceToMain({ iconDataUrl: cfg.appIcon });
    savedText.textContent = "Icono aplicado ✓";
  } catch (error) {
    savedText.textContent = error?.message || "No se pudo usar la imagen.";
  }
  $("z-icon-input").value = "";
});

$("z-icon-clear").addEventListener("click", () => {
  cfg.appIcon = "";
  saveCfg();
  paintIcon();
  syncAppearanceToMain({ iconDataUrl: null });
  savedText.textContent = "Icono predeterminado";
});

fields.provider.addEventListener("change", () => {
  applyProviderToCfg(fields.provider.value);
  paintProviderFields();
});

fields.temp.addEventListener("input", () => {
  fields.tempVal.textContent = Number(fields.temp.value).toFixed(1);
});

$("z-toggle-key").addEventListener("click", () => {
  const hidden = fields.apiKey.type === "password";
  fields.apiKey.type = hidden ? "text" : "password";
  $("z-toggle-key").textContent = hidden ? "Ocultar" : "Ver";
});

$("z-test").addEventListener("click", async () => {
  const resultEl = $("z-test-result");
  if (!desktop?.listModels) {
    resultEl.textContent = "Solo en la app de escritorio.";
    return;
  }
  readFieldsIntoConfig();
  if (providerNeedsKey() && !cfg.apiKey) {
    resultEl.textContent = "Falta la clave de API.";
    lastTestInfo = { ok: false, label: "falta la clave de API" };
    return;
  }
  resultEl.textContent = "Probando…";
  try {
    const result = await desktop.listModels(cfg.apiKey, cfg.endpoint || "", cfg.provider);
    if (result?.ok) {
      const count = Array.isArray(result.models) ? result.models.length : 0;
      resultEl.textContent = count ? `✓ Conectado · ${count} modelos` : "✓ Conectado";
      lastTestInfo = { ok: true, label: count ? `correcta (${count} modelos)` : "correcta" };
    } else {
      resultEl.textContent = `✕ ${friendlyError(result?.error || "Error de conexión.")}`;
      lastTestInfo = { ok: false, label: "con error" };
    }
  } catch (error) {
    resultEl.textContent = `✕ ${friendlyError(error?.message || "Error de conexión.")}`;
    lastTestInfo = { ok: false, label: "con error" };
  }
});

/* ---------------- Eventos: personalidad, permisos, búsqueda y soporte ---------------- */

fields.promptPreset.addEventListener("change", () => applyPromptPreset(fields.promptPreset.value));

fields.systemPrompt.addEventListener("input", () => {
  cfg.promptPreset = "propio";
  fields.promptPreset.value = "propio";
  cfg.systemPrompt = fields.systemPrompt.value;
  const state = $("z-prompt-state");
  if (state) state.textContent = "Personalizada";
  saveCfg();
});

const PERM_INPUTS = [
  ["z-perm-apps", "permApps"],
  ["z-perm-volume", "permVolume"],
  ["z-perm-capture", "permCapture"],
  ["z-perm-commands", "permCommands"],
];
PERM_INPUTS.forEach(([id, field]) => {
  $(id).addEventListener("change", (event) => {
    cfg[field] = event.target.checked;
    saveCfg();
    paintPermissions();
    emit("zoraq:config-updated", { config: getConfig() });
  });
});

const ASSIST_INPUTS = [
  ["z-assist-screen", "assistScreen"],
  ["z-assist-control", "assistControl"],
  ["z-assist-web", "assistWeb"],
  ["z-assist-confirm", "assistConfirm"],
];
ASSIST_INPUTS.forEach(([id, field]) => {
  $(id).addEventListener("change", (event) => {
    cfg[field] = event.target.checked;
    saveCfg();
    emit("zoraq:config-updated", { config: getConfig() });
  });
});

/* ---------------- Integraciones: Google ---------------- */

const GOOGLE_INPUTS = [
  ["z-google-cal-read", "googleCalRead"],
  ["z-google-cal-write", "googleCalWrite"],
  ["z-google-mail-read", "googleMailRead"],
  ["z-google-mail-write", "googleMailWrite"],
  ["z-google-tasks", "googleTasks"],
  ["z-google-drive", "googleDrive"],
  ["z-google-docs", "googleDocs"],
  ["z-google-contacts", "googleContacts"],
];
GOOGLE_INPUTS.forEach(([id, field]) => {
  $(id).addEventListener("change", (event) => {
    cfg[field] = event.target.checked;
    saveCfg();
    emit("zoraq:config-updated", { config: getConfig() });
    refreshGoogleStatus();
  });
});

function setGoogleMessage(text) {
  const el = $("z-google-message");
  if (el) el.textContent = String(text || "");
}

async function refreshGoogleStatus() {
  const statusEl = $("z-google-status");
  const disconnectBtn = $("z-google-disconnect");
  const msg = $("z-google-message");
  if (!desktop?.googleStatus) {
    if (statusEl) statusEl.textContent = "Solo en la app de escritorio.";
    return null;
  }
  try {
    const status = await desktop.googleStatus({ enabled: googleEnabledFlags() });
    if (!status?.ok) return null;
    if (statusEl) {
      statusEl.textContent = status.connected
        ? `Conectado como ${status.email || "tu cuenta de Google"}`
        : "Desconectado";
    }
    if (disconnectBtn) disconnectBtn.disabled = !status.connected;
    const idInput = $("z-google-client-id");
    if (idInput && !idInput.value && status.clientId) idInput.value = status.clientId;
    const secretInput = $("z-google-client-secret");
    if (secretInput) {
      secretInput.placeholder = status.hasSecret
        ? "Guardado y cifrado (déjalo vacío para conservarlo)"
        : "Solo si tu cliente lo tiene";
    }
    if (msg) {
      if (!status.canEncrypt) {
        msg.textContent = "El almacén seguro del sistema no está disponible: no se pueden guardar tokens de Google.";
      } else if (status.connected && status.missing?.length) {
        msg.textContent = `Faltan permisos: ${status.missing.join(", ")}. Pulsa Conectar con Google para concederlos.`;
      } else if (status.connected) {
        const flags = googleEnabledFlags();
        const labels = Object.keys(GOOGLE_PERMISSION_LABELS)
          .filter((k) => flags[k])
          .map((k) => GOOGLE_PERMISSION_LABELS[k]);
        msg.textContent = `Permisos activos: ${labels.length ? labels.join(", ") : "ninguno"}.`;
      } else if (!status.clientId) {
        msg.textContent = "Añade tu Client ID o importa credentials.json y pulsa Conectar con Google.";
      } else {
        msg.textContent = "Elige los permisos y pulsa Conectar con Google.";
      }
    }
    return status;
  } catch (error) {
    logError("google", error);
    return null;
  }
}

async function connectGoogle() {
  if (!desktop?.googleConnect) return;
  const btn = $("z-google-connect");
  const idInput = $("z-google-client-id");
  const secretInput = $("z-google-client-secret");
  const enabled = googleEnabledFlags();
  if (!Object.values(enabled).some(Boolean)) {
    setGoogleMessage("Activa al menos un interruptor de Google antes de conectar.");
    return;
  }
  if (btn) btn.disabled = true;
  let finalMessage = "";
  try {
    const conf = await desktop.googleConfigure({
      clientId: idInput?.value.trim() || "",
      clientSecret: secretInput?.value.trim() || "",
    });
    if (!conf?.ok) {
      await refreshGoogleStatus();
      setGoogleMessage(conf?.error || "No se pudieron guardar las credenciales.");
      return;
    }
    if (!conf.clientId) {
      await refreshGoogleStatus();
      setGoogleMessage("Falta el Client ID. Escríbelo o importa credentials.json.");
      return;
    }
    if (secretInput) secretInput.value = "";
    setGoogleMessage("Abriendo el navegador para iniciar sesión en Google…");
    const result = await desktop.googleConnect({ enabled });
    finalMessage = result?.ok
      ? `Conectado como ${result.email || "tu cuenta de Google"}.`
      : result?.error || "No se pudo conectar con Google.";
    if (result?.ok) desktop.bringToFront?.();
  } catch (error) {
    logError("google", error);
    finalMessage = "No se pudo conectar con Google.";
  } finally {
    if (btn) btn.disabled = false;
    await refreshGoogleStatus();
    if (finalMessage) setGoogleMessage(finalMessage);
  }
}

async function disconnectGoogle() {
  if (!desktop?.googleDisconnect) return;
  try {
    const result = await desktop.googleDisconnect();
    await refreshGoogleStatus();
    setGoogleMessage(
      result?.ok ? "Desconectado. El acceso se revocó y los tokens se borraron." : result?.error || "No se pudo desconectar.",
    );
  } catch (error) {
    logError("google", error);
    setGoogleMessage("No se pudo desconectar de Google.");
  }
}

async function importGoogleFile(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const text = await file.text();
    const result = await desktop?.googleImportCredentials?.(text);
    if (!result?.ok) {
      setGoogleMessage(result?.error || "No se pudo importar credentials.json.");
      return;
    }
    const idInput = $("z-google-client-id");
    if (idInput) idInput.value = result.clientId || "";
    const secretInput = $("z-google-client-secret");
    if (secretInput) {
      secretInput.value = "";
      secretInput.placeholder = result.hasSecret ? "Guardado y cifrado" : "Solo si tu cliente lo tiene";
    }
    setGoogleMessage("Credenciales importadas. Elige los permisos y pulsa Conectar con Google.");
  } catch (error) {
    logError("google", error);
    setGoogleMessage("No se pudo leer el archivo.");
  }
}

$("z-google-connect").addEventListener("click", connectGoogle);
$("z-google-disconnect").addEventListener("click", disconnectGoogle);
$("z-google-import").addEventListener("click", () => $("z-google-file").click());
$("z-google-file").addEventListener("change", importGoogleFile);

$("z-nokey-settings").addEventListener("click", () => {
  openPanel("settings");
  setTimeout(() => fields.apiKey.focus(), 80);
});

$("z-nokey-ollama").addEventListener("click", async () => {
  applyProviderToCfg("ollama");
  cfg.provider = "ollama";
  cfg.apiKey = "";
  paintProviderFields();
  await saveSettings();
  showStatus("Ollama seleccionado · sin clave", 3500);
  input.focus();
});

$("z-nokey-example").addEventListener("click", () => {
  openPanel("chat");
  if (activeView !== "chat") setView("chat");
  input.value = EXAMPLE_PROMPT;
  autosize();
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
});

$("z-search-btn").addEventListener("click", () => {
  if ($("z-search-row").hidden) openHistorySearch();
  else closeHistorySearch();
});
$("z-search-close").addEventListener("click", closeHistorySearch);
$("z-history-search").addEventListener("input", applyHistorySearch);
$("z-history-search").addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.stopPropagation();
    closeHistorySearch();
  }
});

$("z-shortcuts-btn").addEventListener("click", () => toggleShortcuts());
$("z-shorts-close").addEventListener("click", () => { $("z-shortcuts").hidden = true; });

bindOnboardingEvents();
$("z-open-onboarding").addEventListener("click", openOnboarding);

$("z-confirm-cancel").addEventListener("click", () => resolveConfirm(false));
$("z-confirm-ok").addEventListener("click", () => resolveConfirm(true));

$("z-export").addEventListener("click", exportConfig);
$("z-import").addEventListener("click", () => $("z-import-file").click());
$("z-import-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (file) await importConfigFile(file);
});
$("z-diagnostics").addEventListener("click", copyDiagnostics);

document.addEventListener("keydown", (event) => {
  if ($("zo-overlay")?.classList.contains("open")) {
    if (event.key === "Escape") {
      event.preventDefault();
      finishOnboarding(true);
    }
    return;
  }
  const mod = event.ctrlKey || event.metaKey;
  const key = String(event.key || "").toLowerCase();
  if (event.key === "Escape") {
    if (closeTopOverlay()) {
      event.preventDefault();
    } else if (!$("z-search-row").hidden && (document.activeElement === $("z-history-search") || activeView === "chat")) {
      if (document.activeElement === $("z-history-search")) {
        closeHistorySearch();
        event.preventDefault();
      }
    } else if (streaming || assistantAbort) {
      assistantAbort = true;
      showStatus("Deteniendo…", 1500);
    }
    return;
  }
  if (mod && key === "k") {
    event.preventDefault();
    toggleShortcuts();
    return;
  }
  if (mod && !event.shiftKey && key === "f") {
    event.preventDefault();
    openHistorySearch();
    return;
  }
  if (mod && event.shiftKey && key === "n") {
    event.preventDefault();
    newChat();
    return;
  }
  if (mod && ["1", "2"].includes(event.key)) {
    event.preventDefault();
    const view = ["chat", "live"][Number(event.key) - 1];
    if (!panel.classList.contains("open")) openPanel(view);
    else setView(view);
  }
});

fields.claps.addEventListener("change", () => {
  try {
    localStorage.setItem(CLAP_KEY, fields.claps.checked ? "on" : "off");
  } catch {
    /* sin almacenamiento */
  }
});

fields.autohide.addEventListener("change", () => {
  cfg.autoHideDock = fields.autohide.checked;
  saveCfg();
  desktop?.setDockAutoHide?.(cfg.autoHideDock);
});

$("z-save").addEventListener("click", () => {
  saveSettings();
});

$("z-reset").addEventListener("click", () => {
  resetSettings();
});

$("z-send").addEventListener("click", () => {
  sendMessage();
});

input.addEventListener("input", autosize);
input.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

document.querySelectorAll(".z-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    openPanel("chat");
    input.value = chip.dataset.prompt || "";
    autosize();
    input.focus();
  });
});

micBtn.addEventListener("click", toggleDictation);

$("z-attach").addEventListener("click", () => $("z-file").click());
$("z-file").addEventListener("change", async (event) => {
  const files = Array.from(event.target.files || []);
  event.target.value = "";
  if (files.length) await addFiles(files);
});

/* Arrastrar archivos a la ventana */
["dragenter", "dragover"].forEach((type) => {
  document.addEventListener(type, (event) => {
    if (event.dataTransfer?.types?.includes("Files")) event.preventDefault();
  });
});
document.addEventListener("drop", async (event) => {
  if (!event.dataTransfer?.files?.length) return;
  event.preventDefault();
  await addFiles(Array.from(event.dataTransfer.files));
});

/* ---------------- Arranque ---------------- */

async function init() {
  // Icono guardado en la app principal (por si se borró el almacenamiento local).
  if (desktop?.appearanceGet && !cfg.appIcon) {
    try {
      const saved = await desktop.appearanceGet();
      if (typeof saved?.iconDataUrl === "string" && saved.iconDataUrl.startsWith("data:image/")) {
        cfg.appIcon = saved.iconDataUrl;
        saveCfg();
      }
    } catch {
      /* primera ejecución */
    }
  }

  applyTheme();
  paintAppearanceControls();
  syncAppearanceToMain({ iconDataUrl: cfg.appIcon || null });

  await initProviders();
  paintProviderFields();
  refreshGoogleStatus();

  if (!cfg.saveHistory) {
    try {
      localStorage.removeItem(HIST_KEY);
    } catch {
      /* sin almacenamiento */
    }
  } else {
    restoreHistory();
  }
  if (!conversation.length) showWelcome(true);

  setView("chat");
  panel.classList.add("open");
  desktop?.setDockAutoHide?.(!!cfg.autoHideDock);

  // Órdenes que llegaron del dock mientras la ventana cargaba.
  booted = true;
  for (const action of earlyActions.splice(0)) {
    try {
      handleDesktopAction(action);
    } catch (error) {
      logError("app", error);
    }
  }

  // Asistente inicial: se abre automáticamente si aún no se completó.
  if (isOnboarded()) {
    try {
      Promise.resolve(desktop?.onboardingComplete?.({ skipped: true, synced: true })).catch(() => {});
    } catch {
      /* sin puente */
    }
  } else {
    openOnboarding();
  }
}

init().catch((error) => {
  logError("app", error);
  showStatus("Algo falló al arrancar.", 5000);
});
