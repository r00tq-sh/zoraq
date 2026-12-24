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
  chatBg: "",
  assistantColor: "",
  userColor: "",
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
    if (!isValidHex(merged.accentColor)) merged.accentColor = ACCENTS.sky.color;
    for (const key of ["chatBg", "assistantColor", "userColor"]) {
      if (merged[key] && !isValidHex(merged[key])) merged[key] = "";
    }
    if (typeof merged.appIcon !== "string" || (merged.appIcon && !merged.appIcon.startsWith("data:image/"))) {
      merged.appIcon = "";
    }
    if (!PROMPT_PRESET_KEYS.includes(merged.promptPreset)) merged.promptPreset = "identidad";
    if (typeof merged.systemPrompt !== "string" || !merged.systemPrompt.trim()) {
      merged.systemPrompt = PROMPT_PRESETS.identidad;
    }
    if (merged.systemPrompt.length > 4000) merged.systemPrompt = merged.systemPrompt.slice(0, 4000);
    for (const key of ["autoTts", "saveHistory", "autoHideDock", "onboarded", "permApps", "permVolume", "permCapture", "permCommands"]) {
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
  if (cfg.accent === "custom" && isValidHex(cfg.accentColor)) return cfg.accentColor;
  return ACCENTS[cfg.accent]?.color || cfg.accentColor || ACCENTS.sky.color;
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
  const bg = cfg.chatBg || defaultChatBg(accent);
  const surface = cfg.assistantColor || defaultAssistantColor(accent);
  const user = cfg.userColor || accent;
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
      chatBg: cfg.chatBg,
      assistantColor: cfg.assistantColor,
      userColor: cfg.userColor,
      autoTts: !!cfg.autoTts,
      saveHistory: !!cfg.saveHistory,
      autoHideDock: !!cfg.autoHideDock,
      promptPreset: cfg.promptPreset,
      systemPrompt: cfg.systemPrompt,
      permApps: !!cfg.permApps,
      permVolume: !!cfg.permVolume,
      permCapture: !!cfg.permCapture,
      permCommands: !!cfg.permCommands,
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
  if (typeof data.accent === "string" && (ACCENTS[data.accent] || data.accent === "custom")) next.accent = data.accent;
  if (isValidHex(data.accentColor)) next.accentColor = data.accentColor.toLowerCase();
  for (const key of ["chatBg", "assistantColor", "userColor"]) {
    if (data[key] === "") next[key] = "";
    else if (isValidHex(data[key])) next[key] = data[key].toLowerCase();
  }
  for (const key of ["autoTts", "saveHistory", "autoHideDock", "permApps", "permVolume", "permCapture", "permCommands"]) {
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
  const accent = currentAccent();
  document.querySelectorAll(".z-mode-opt").forEach((b) => b.classList.toggle("active", b.dataset.mode === cfg.mode));
  document.querySelectorAll(".z-swatch").forEach((b) => b.classList.toggle("active", b.dataset.accent === cfg.accent));
  const setColor = (inputId, hexId, value) => {
    const el = $(inputId);
    const label = $(hexId);
    if (el) el.value = value.toLowerCase();
    if (label) label.textContent = value.toUpperCase();
  };
  setColor("z-accent-custom", "z-accent-custom", accent);
  setColor("z-chatbg", "z-chatbg-hex", cfg.chatBg || defaultChatBg(accent));
  setColor("z-assistant", "z-assistant-hex", cfg.assistantColor || defaultAssistantColor(accent));
  setColor("z-user", "z-user-hex", cfg.userColor || accent);
  const accentInput = $("z-accent-custom");
  if (accentInput) accentInput.title = `Color de acento propio (${(ACCENTS[cfg.accent]?.label || "Personalizado")})`;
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
  if (id === "custom" || !ACCENTS[id]) return;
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
  if (view === "settings") paintProviderFields();
}

function openPanel(view = "chat") {
  panel.classList.add("open");
  if (view !== activeView) setView(view);
  else if (view === "live" && !liveMode) startLive();
  if (view === "chat") setTimeout(() => input.focus(), 40);
}

function closePanel() {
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
    .filter((m) => m.text || (m.attachments ?? []).length)
    .map((m) => ({
      role: m.role,
      text: m.text || "",
      attachments: (m.attachments ?? []).map((a) => ({ mimeType: a.mimeType, data: a.data })),
    }));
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
  setStatus(liveMode ? "En vivo" : "Pensando...");
  typing.classList.add("show");
  scrollToBottom();

  const assistantMessage = { role: "assistant", text: "" };
  conversation.push(assistantMessage);
  let bubble = null;
  let full = "";
  let finishReason = "";
  let failure = "";
  let paintTimer = null;
  let lastPaint = 0;
  let replyEl = null;

  const paint = () => {
    paintTimer = null;
    if (!replyEl) {
      typing.classList.remove("show");
      replyEl = addMsgEl("assistant", "");
      bubble = replyEl;
    }
    lastPaint = performance.now();
    bubble.textContent = full;
    scrollToBottom();
  };

  const schedulePaint = () => {
    if (paintTimer) return;
    const wait = Math.max(0, 70 - (performance.now() - lastPaint));
    paintTimer = setTimeout(paint, wait);
  };

  const payload = {
    apiKey: cfg.apiKey,
    model: cfg.model || PROVIDERS[cfg.provider]?.model || "gemini-3.5-flash-lite",
    system: `${cfg.systemPrompt || PROMPT_PRESETS.identidad}${TONE_RULES[cfg.tone] || ""}${langRule(cfg.lang)}`,
    temperature: cfg.temperature,
    endpoint: cfg.endpoint || "",
    provider: cfg.provider || "gemini",
    messages: buildPayloadMessages(),
    webSearch: false,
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
    if (error?.name !== "AbortError") {
      failure = error?.message || "No se pudo obtener respuesta.";
      logError("chat", failure);
    }
  } finally {
    if (paintTimer) clearTimeout(paintTimer);
    paintTimer = null;
    streaming = false;
  }

  typing.classList.remove("show");
  const cleaned = full.trim();

  if (cleaned) {
    assistantMessage.text = cleaned;
    if (replyEl) bubble.textContent = cleaned;
    else addMsgEl("assistant", cleaned);
    scrollToBottom();
    setStatus(liveMode ? "En vivo" : "Listo");
    saveHistory();
    emit("zoraq:reply", { text: cleaned });
    if (cfg.autoTts && !options.fromLive) speakText(cleaned);
    return cleaned;
  }

  // Sin respuesta: se quita de la conversación y se muestra el error.
  conversation = conversation.filter((message) => message !== assistantMessage);
  const message = failure ? friendlyError(failure) : finishReason ? finishReasonMessage(finishReason) : "(Sin respuesta)";
  if (replyEl) bubble.textContent = `⚠︎ ${message}`;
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

$("z-accent-custom").addEventListener("input", (event) => {
  if (!isValidHex(event.target.value)) return;
  cfg.accent = "custom";
  cfg.accentColor = event.target.value.toLowerCase();
  saveCfg();
  applyTheme();
  paintAppearanceControls();
});

$("z-chatbg").addEventListener("input", (event) => {
  if (!isValidHex(event.target.value)) return;
  cfg.chatBg = event.target.value.toLowerCase();
  saveCfg();
  applyTheme();
  paintAppearanceControls();
});

$("z-assistant").addEventListener("input", (event) => {
  if (!isValidHex(event.target.value)) return;
  cfg.assistantColor = event.target.value.toLowerCase();
  saveCfg();
  applyTheme();
  paintAppearanceControls();
});

$("z-user").addEventListener("input", (event) => {
  if (!isValidHex(event.target.value)) return;
  cfg.userColor = event.target.value.toLowerCase();
  saveCfg();
  applyTheme();
  paintAppearanceControls();
});

$("z-reset-colors").addEventListener("click", () => {
  cfg.chatBg = "";
  cfg.assistantColor = "";
  cfg.userColor = "";
  saveCfg();
  applyTheme();
  paintAppearanceControls();
  savedText.textContent = "Colores del tema";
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
  if (mod && ["1", "2", "3"].includes(event.key)) {
    event.preventDefault();
    const view = ["chat", "live", "settings"][Number(event.key) - 1];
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
