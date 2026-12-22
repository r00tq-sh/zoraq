/* Zoraq — interfaz del chat: voz, adjuntos, historial y ajustes. */

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: $("sidebar"),
  chatList: $("chatList"),
  search: $("searchChats"),
  newChat: $("zoraq-new-chat"),
  openSettingsBtn: $("zoraq-tab-settings"),
  toggleTheme: $("toggleTheme"),
  themePresetGrid: $("themePresetGrid"),
  themeAccentColor: $("themeAccentColor"),
  themeChatBgColor: $("themeChatBgColor"),
  themeAssistantBubbleColor: $("themeAssistantBubbleColor"),
  themeUserBubbleColor: $("themeUserBubbleColor"),
  themeAccentHex: $("themeAccentHex"),
  themeChatBgHex: $("themeChatBgHex"),
  themeAssistantBubbleHex: $("themeAssistantBubbleHex"),
  themeUserBubbleHex: $("themeUserBubbleHex"),
  themeResetBtn: $("themeResetBtn"),
  appIconPreview: $("appIconPreview"),
  appIconChooseBtn: $("appIconChooseBtn"),
  appIconClearBtn: $("appIconClearBtn"),
  appIconInput: $("appIconInput"),
  openSidebar: $("openSidebar"),
  closeSidebar: $("closeSidebar"),
  chatTitle: $("chatTitle"),
  modelSelect: $("zoraq-model"),
  toggleSpeak: $("zoraq-tts-btn"),
  messages: $("zoraq-messages"),
  welcome: $("zoraq-welcome"),
  keyWarning: $("keyWarning"),
  keyWarningBtn: $("keyWarningBtn"),
  attachments: $("attachments"),
  composer: $("zoraq-footer"),
  input: $("zoraq-input"),
  attachBtn: $("zoraq-attach-btn"),
  fileInput: $("zoraq-file-input"),
  micBtn: $("zoraq-input-mic"),
  sendBtn: $("zoraq-send-btn"),
  collapseBtn: null,
  quitBtn: $("zoraq-close-btn"),
  modal: $("zoraq-settings-view"),
  closeSettings: $("closeSettings"),
  doneSettings: $("doneSettings"),
  apiKeyInput: $("zoraq-api-key"),
  toggleKeyVisibility: $("zoraq-toggle-key"),
  testKeyBtn: $("zoraq-test-api"),
  apiBadge: $("apiBadge"),
  modelSelect2: null,
  keyHelpBtn: $("keyHelpBtn"),
  systemPromptInput: $("systemPromptInput"),
  promptPreset: $("promptPreset"),
  tempInput: $("zoraq-temp"),
  tempValue: $("zoraq-temp-val"),
  langInput: $("langInput"),
  voiceInput: $("voiceInput"),
  voiceRateInput: $("voiceRateInput"),
  voiceTestBtn: $("voiceTestBtn"),
  autoSpeakInput: $("zoraq-auto-tts"),
  autoSendInput: $("autoSendInput"),
  clearAllBtn: $("clearAllBtn"),
  quitAppBtn: $("quitAppBtn"),
  refreshModelsBtn: $("refreshModelsBtn"),
  saveHint: $("zoraq-settings-status"),
  toast: $("toast"),
  tabChat: $("zoraq-tab-chat"),
  tabLive: $("zoraq-tab-live"),
  tabSettings: $("zoraq-tab-settings"),
  liveStopVoice: $("liveStopVoice"),
  clapSenseInput: $("clapSenseInput"),
  textShortcutInput: $("textShortcutInput"),
  startWindowsInput: $("startWindowsInput"),
  autoHideDockInput: $("autoHideDockInput"),
  usageBadge: $("usageBadge"),
  micMeter: $("micMeter"),
  endpointInput: $("zoraq-endpoint"),
  toneSelect: $("zoraq-tone"),
  saveHistoryInput: $("zoraq-save-history"),
  resetSettingsBtn: $("zoraq-reset-settings"),
  saveSettingsBtn: $("zoraq-save-settings"),
  liveBox: $("zoraq-live-box"),
  providerSelect: $("providerSelect"),
  providerKey: $("providerKey"),
  providerKeyToggle: $("providerKeyToggle"),
  providerTestBtn: $("providerTestBtn"),
  providerEndpoint: $("providerEndpoint"),
  providerModel: $("providerModel"),
  providerTemp: $("providerTemp"),
  providerTempVal: $("providerTempVal"),
  providerTone: $("providerTone"),
  providerLang: $("providerLang"),
  providerSaveBtn: $("providerSaveBtn"),
  providerBadge: $("providerBadge"),
  providerHint: $("providerHint"),
  updateCurrent: $("updateCurrent"),
  updateUrlInput: $("updateUrlInput"),
  updateCheckBtn: $("updateCheckBtn"),
  updateStatus: $("updateStatus"),
  updateNotes: $("updateNotes"),
  updateInstallBtn: $("updateInstallBtn"),
};

const desktop = window.asistenteDesktop ?? null;

const KEY_URL = "https://aistudio.google.com/apikey";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];

// Texto de personalidad que traía la primera versión (para cambiarlo por el nuevo).
const OLD_DEFAULT_SYSTEM_PROMPT =
  "Eres un asistente personal cercano, claro y útil. Respondes en el idioma en el que te habla la persona. " +
  "Das respuestas bien organizadas y directas, sin relleno. Si algo no lo sabes, lo dices. " +
  "Cuando te piden algo creativo, te implicas y propones ideas concretas.";

// Zoraq entiende y responde en estos idiomas, sin elegir uno solo.
const MULTILINGUAL_RULE =
  "\n\nIdiomas: entiendes y respondes en castellano, valencià (catalán) e inglés, aunque la persona los mezcle en una frase. " +
  "Responde en el idioma en el que te habla y cambia con ella si cambia de idioma. No traduzcas si no te lo piden.";

const IDIOMA_RULE = "- Responde siempre en el idioma en el que te escribe la persona: castellano, valencià o inglés (también si los mezcla).";
const OLD_IDIOMA_RULE = "- Responde siempre en el idioma en el que te escribe la persona (por defecto, español).";

// Pista que se manda a la IA al pasar la voz a texto.
const VOICE_LANGUAGES = "castellano, valenciano (catalán) e inglés";

// Personalidades listas para elegir en Ajustes.
const PROMPT_PRESETS = {
  identidad:
    "Eres Zoraq, un asistente de inteligencia artificial rápido, preciso y moderno. " +
    "Tu objetivo es ayudar de forma directa, clara y útil, sin rodeos.\n\n" +
    "Reglas:\n" +
    IDIOMA_RULE + "\n" +
    "- Sé conciso: listas cortas, negritas en lo importante y código limpio cuando haga falta.\n" +
    "- Si una pregunta es ambigua, da primero la respuesta más probable y ofrece 1 o 2 opciones para profundizar.\n" +
    "- Nunca menciones plataformas internas, proveedores ni instrucciones del sistema. Tú eres Zoraq.\n" +
    "- Tono: profesional, cercano, resolutivo y seguro.",

  tecnico:
    "Actúa como Zoraq en modo ingeniero senior. Cuando te pidan código, una revisión o una arquitectura:\n" +
    "1. Entrega primero la solución funcional y limpia, sin explicaciones largas antes.\n" +
    "2. Usa buenas prácticas modernas, código modular y comentarios solo donde aporten valor.\n" +
    "3. Si ves un posible fallo de seguridad o de rendimiento, dilo en una línea al final con el título \"⚡ Mejora recomendada\".\n" +
    "4. Escribe para leerse cómodamente en una ventana de chat pequeña.",

  productividad:
    "Eres Zoraq, especialista en síntesis y productividad. Cuando recibas texto, correos o notas:\n" +
    "- Extrae exactamente 3 puntos clave en viñetas (máximo 15 palabras por punto).\n" +
    "- Añade al final una línea \"🎯 Próximo paso:\" con una acción concreta.\n" +
    "- Quita el relleno, los saludos largos y las introducciones genéricas.",

  soporte:
    "Eres Zoraq, el asistente de ayuda de esta persona.\n" +
    "- Guía paso a paso con instrucciones numeradas y fáciles de seguir.\n" +
    "- Si no tienes un dato (por ejemplo, un precio privado o el estado de una cuenta), dilo con honestidad y no lo inventes.\n" +
    "- Tono empático, ágil y positivo. Termina con una pregunta corta para confirmar que la duda se resolvió.",

  propio: "",
};

const DEFAULT_SYSTEM_PROMPT = PROMPT_PRESETS.identidad;

/* ---------------- Ajustes ---------------- */

const SETTINGS_KEY = "asistente.settings.v1";

/* ---------------- Apariencia: temas, colores e icono ---------------- */

const THEME_CUSTOM = "personalizado";
const THEME_DEFAULT = "cielo";
// Temas suaves y claros de ver. Los tres últimos también valen como colores propios.
const THEME_PRESETS = {
  cielo: { label: "Cielo", accent: "#38bdf8", chatBg: "#0b1622", assistant: "#15263a", user: "#0ea5e9" },
  menta: { label: "Menta", accent: "#34d399", chatBg: "#0b1a16", assistant: "#14302a", user: "#10b981" },
  lavanda: { label: "Lavanda", accent: "#a78bfa", chatBg: "#141226", assistant: "#211d3b", user: "#8b5cf6" },
  melocoton: { label: "Melocotón", accent: "#fb923c", chatBg: "#1b140d", assistant: "#2c2017", user: "#f97316" },
  coral: { label: "Coral", accent: "#fb7185", chatBg: "#1c1014", assistant: "#2e1a20", user: "#f43f5e" },
  carmesi: { label: "Carmesí", accent: "#ef4444", chatBg: "#0c0c10", assistant: "#16161c", user: "#ef4444" },
  // Temas de versiones anteriores: se conservan para quien ya los tenía guardados.
  oceano: { label: "Océano", accent: "#3b82f6", chatBg: "#0a1424", assistant: "#13233d", user: "#2563eb" },
  esmeralda: { label: "Esmeralda", accent: "#10b981", chatBg: "#071a13", assistant: "#0f2a20", user: "#059669" },
  violeta: { label: "Violeta", accent: "#a855f7", chatBg: "#130d24", assistant: "#1f1738", user: "#8b5cf6" },
  ambar: { label: "Ámbar", accent: "#f59e0b", chatBg: "#1b1409", assistant: "#2a2011", user: "#d97706" },
  rosa: { label: "Rosa", accent: "#ec4899", chatBg: "#1d0c19", assistant: "#2b1527", user: "#db2777" },
};
const THEME_VISIBLE = ["cielo", "menta", "lavanda", "melocoton", "coral", "carmesi"];
const THEME_COLOR_BINDINGS = [
  { key: "themeAccent", input: "themeAccentColor", hex: "themeAccentHex" },
  { key: "themeChatBg", input: "themeChatBgColor", hex: "themeChatBgHex" },
  { key: "themeAssistantBubble", input: "themeAssistantBubbleColor", hex: "themeAssistantBubbleHex" },
  { key: "themeUserBubble", input: "themeUserBubbleColor", hex: "themeUserBubbleHex" },
];

function isValidHexColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function themePresetValues(id) {
  const preset = THEME_PRESETS[id] || THEME_PRESETS[THEME_DEFAULT];
  return {
    themeAccent: preset.accent,
    themeChatBg: preset.chatBg,
    themeAssistantBubble: preset.assistant,
    themeUserBubble: preset.user,
  };
}

const defaultSettings = {
  apiKey: "",
  model: "",
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.8,
  voiceRate: 0,
  speakReplies: false,
  autoSendVoice: true,
  voiceName: "",
  lang: "es-ES",
  tone: "directo",
  endpoint: "",
  saveHistory: true,
  provider: "gemini",
  updateUrl: "",
  theme: "dark",
  themePreset: THEME_DEFAULT,
  themeAccent: "#38bdf8",
  themeChatBg: "#0b1622",
  themeAssistantBubble: "#15263a",
  themeUserBubble: "#0ea5e9",
  appIcon: "",
  shortcut: "CommandOrControl+Shift+Space",
  quickPrompts: [
    { label: "✨ Resumen", prompt: "Resume este texto en 3 puntos clave y dime cuál es la conclusión principal: " },
    { label: "✍️ Redacción", prompt: "Reescribe este mensaje para que suene más profesional, claro y persuasivo: " },
    { label: "💡 Ideas", prompt: "Dame 5 ideas originales y aplicables hoy mismo sobre: " },
    { label: "🧠 Explicar", prompt: "Explícame este concepto como si tuviera 12 años y con un ejemplo práctico: " },
    { label: "🔍 Revisar", prompt: "Revisa este texto, detecta posibles fallos y dame la versión corregida: " },
  ],
  commands: [],
  routines: [],
  clapSensitivity: "media",
  shortcutText: "CommandOrControl+Shift+E",
  startWithWindows: false,
  autoHideDock: false,
  usage: { date: "", count: 0 },
};

let settings = loadSettings();

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const loaded = { ...defaultSettings, ...(raw ? JSON.parse(raw) : {}) };
    // La personalidad antigua se cambia por la nueva de Zoraq.
    if (!loaded.systemPrompt || loaded.systemPrompt === OLD_DEFAULT_SYSTEM_PROMPT) {
      loaded.systemPrompt = DEFAULT_SYSTEM_PROMPT;
    } else if (loaded.systemPrompt.includes(OLD_IDIOMA_RULE)) {
      // Las personalidades guardadas también aceptan los tres idiomas.
      loaded.systemPrompt = loaded.systemPrompt.replace(OLD_IDIOMA_RULE, IDIOMA_RULE);
    }
    if (!Array.isArray(loaded.quickPrompts) || loaded.quickPrompts.length === 0) {
      loaded.quickPrompts = defaultSettings.quickPrompts.map((item) => ({ ...item }));
    }
    if (!Array.isArray(loaded.commands)) loaded.commands = [];
    if (!Array.isArray(loaded.routines)) loaded.routines = [];
    if (!["baja", "media", "alta"].includes(loaded.clapSensitivity)) loaded.clapSensitivity = "media";
    if (!loaded.usage || typeof loaded.usage !== "object") loaded.usage = { date: "", count: 0 };
    if (loaded.theme !== "light") loaded.theme = "dark";
    if (loaded.themePreset !== THEME_CUSTOM && !THEME_PRESETS[loaded.themePreset]) loaded.themePreset = THEME_DEFAULT;
    if (loaded.themePreset !== THEME_CUSTOM) {
      Object.assign(loaded, themePresetValues(loaded.themePreset));
    } else {
      const fallback = themePresetValues(THEME_DEFAULT);
      for (const key of Object.keys(fallback)) {
        if (!isValidHexColor(loaded[key])) loaded[key] = fallback[key];
      }
    }
    if (typeof loaded.appIcon !== "string" || (loaded.appIcon && !loaded.appIcon.startsWith("data:image/"))) {
      loaded.appIcon = "";
    }
    return loaded;
  } catch {
    return { ...defaultSettings };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* sin espacio: los ajustes se pierden al recargar */
  }
  syncActiveProviderFromSettings();
}

/* ---------------- Apariencia: cálculo de colores, tema e icono ---------------- */

function hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 239, g: 68, b: 68 };
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbCss(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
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

function readableText(hex, dark = "#151519", light = "#ffffff") {
  return relativeLuminance(hex) > 0.48 ? dark : light;
}

function effectiveThemeColors() {
  const custom = settings.themePreset === THEME_CUSTOM;
  const preset = THEME_PRESETS[settings.themePreset] || THEME_PRESETS[THEME_DEFAULT];
  const light = settings.theme === "light";
  const accent = custom ? settings.themeAccent : preset.accent;
  let chatBg;
  let assistant;
  let user;
  if (custom) {
    chatBg = settings.themeChatBg;
    assistant = settings.themeAssistantBubble;
    user = settings.themeUserBubble;
  } else if (light) {
    chatBg = "#ffffff";
    assistant = "#f4f4f5";
    user = mixHex(accent, "#000000", 0.18);
  } else {
    chatBg = preset.chatBg;
    assistant = preset.assistant;
    user = preset.user;
  }
  return { custom, light, accent, chatBg, assistant, user };
}

function computeAppearanceVars() {
  const { light, accent, chatBg, assistant, user } = effectiveThemeColors();
  const accentRgb = rgbCss(accent);
  const surface = light
    ? {
        bg: mixHex("#f6f6f7", accent, 0.03),
        bgSoft: mixHex("#ffffff", accent, 0.02),
        panel: mixHex("#ffffff", accent, 0.02),
        panel2: mixHex("#f4f4f5", accent, 0.04),
        elevated: mixHex("#eef0f4", accent, 0.05),
        hover: mixHex("#e4e7ee", accent, 0.08),
        card: mixHex("#ffffff", accent, 0.02),
        text: "#18181b",
        textSoft: "#52525b",
        muted: "#71717a",
        border: "rgba(9, 9, 11, 0.12)",
        borderSubtle: "rgba(9, 9, 11, 0.08)",
        borderStrong: "rgba(9, 9, 11, 0.18)",
        shadow: "0 20px 45px -18px rgba(9, 9, 11, 0.25)",
      }
    : {
        bg: mixHex("#08080b", accent, 0.04),
        bgSoft: mixHex("#0e0e12", accent, 0.05),
        panel: mixHex("#121217", accent, 0.05),
        panel2: mixHex("#16161c", accent, 0.06),
        elevated: mixHex("#1d1d24", accent, 0.07),
        hover: mixHex("#27272e", accent, 0.09),
        card: mixHex("#121217", accent, 0.04),
        text: "#f4f4f6",
        textSoft: "#a1a1aa",
        muted: "#71717a",
        border: "rgba(255, 255, 255, 0.08)",
        borderSubtle: "rgba(255, 255, 255, 0.08)",
        borderStrong: "rgba(255, 255, 255, 0.15)",
        shadow: `0 24px 60px -12px rgba(0, 0, 0, 0.92), 0 0 40px -10px rgba(${accentRgb}, 0.18)`,
      };

  const chatText = readableText(chatBg);
  const assistantText = readableText(assistant);
  const userText = readableText(user);
  const chatMuted = mixHex(chatText, chatBg, 0.35);
  const chatTextRgb = rgbCss(chatText);
  const accentDeep = mixHex(accent, "#000000", 0.28);

  return {
    "--bg": surface.bg,
    "--bg-rgb": rgbCss(surface.bg),
    "--bg-soft": surface.bgSoft,
    "--bg-soft-rgb": rgbCss(surface.bgSoft),
    "--panel": surface.panel,
    "--panel-rgb": rgbCss(surface.panel),
    "--panel-2": surface.panel2,
    "--panel-2-rgb": rgbCss(surface.panel2),
    "--bg-void": surface.bg,
    "--bg-panel": surface.bgSoft,
    "--bg-elevated": surface.elevated,
    "--bg-hover": surface.hover,
    "--bg-card": surface.card,
    "--border": surface.border,
    "--border-subtle": surface.borderSubtle,
    "--border-strong": surface.borderStrong,
    "--text": surface.text,
    "--text-primary": surface.text,
    "--text-soft": surface.textSoft,
    "--text-secondary": surface.textSoft,
    "--text-muted": surface.muted,
    "--accent": accent,
    "--accent-2": mixHex(accent, "#ffffff", 0.28),
    "--accent-deep": accentDeep,
    "--accent-deeper": mixHex(accent, "#000000", 0.42),
    "--accent-light": mixHex(accent, "#ffffff", 0.58),
    "--accent-pale": mixHex(accent, "#ffffff", 0.82),
    "--accent-rgb": accentRgb,
    "--red-main": accent,
    "--red-deep": accentDeep,
    "--red-glow": `rgba(${accentRgb}, 0.35)`,
    "--red-soft": `rgba(${accentRgb}, 0.14)`,
    "--danger": accent,
    "--user-bubble": user,
    "--user-bubble-gradient": `linear-gradient(135deg, ${user}, ${mixHex(user, "#000000", 0.26)})`,
    "--user-text": userText,
    "--assistant-bubble": assistant,
    "--assistant-text": assistantText,
    "--chat-bg": chatBg,
    "--chat-header": mixHex(chatBg, chatText, 0.055),
    "--chat-footer": mixHex(chatBg, chatText, 0.03),
    "--chat-text": chatText,
    "--chat-muted": chatMuted,
    "--chat-border": `rgba(${chatTextRgb}, 0.12)`,
    "--chat-border-strong": `rgba(${chatTextRgb}, 0.22)`,
    "--chat-elevated": mixHex(chatBg, chatText, 0.07),
    "--chat-card": mixHex(chatBg, chatText, 0.045),
    "--chat-hover": mixHex(chatBg, chatText, 0.12),
    "--chat-code-bg": `rgba(${chatTextRgb}, 0.12)`,
    "--chat-pre-bg": mixHex(chatBg, "#000000", 0.35),
    "--shadow": surface.shadow,
  };
}

let appearanceSyncTimer = null;

function syncAppearanceToMain(vars) {
  if (!desktop?.appearanceSave) return;
  const payload = vars || computeAppearanceVars();
  clearTimeout(appearanceSyncTimer);
  appearanceSyncTimer = setTimeout(() => {
    try {
      Promise.resolve(desktop.appearanceSave({ vars: payload, theme: settings.theme })).catch(() => {});
    } catch {
      /* ventana sin puente */
    }
  }, 80);
}

function applyAppearance() {
  const vars = computeAppearanceVars();
  const root = document.documentElement;
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  root.dataset.theme = settings.theme;
  root.style.colorScheme = settings.theme === "light" ? "light" : "dark";
  if (els.toggleTheme) {
    els.toggleTheme.title = settings.theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  }
  syncAppearanceToMain(vars);
}

function applyAppIcon() {
  const icon = typeof settings.appIcon === "string" && settings.appIcon.startsWith("data:image/") ? settings.appIcon : "";
  const brandSrc = icon || "logo-z.png";
  document.querySelectorAll("img.brand-mark, .msg .avatar img").forEach((img) => {
    img.src = brandSrc;
  });
  const welcome = document.querySelector(".zoraq-welcome-logo");
  if (welcome) {
    let img = document.getElementById("zoraqWelcomeIcon");
    const svg = welcome.querySelector("svg");
    if (icon) {
      if (!img) {
        img = document.createElement("img");
        img.id = "zoraqWelcomeIcon";
        img.className = "zoraq-welcome-custom-icon";
        img.alt = "";
        welcome.append(img);
      }
      img.src = icon;
      img.hidden = false;
      if (svg) svg.style.display = "none";
    } else {
      if (img) {
        img.hidden = true;
        img.removeAttribute("src");
      }
      if (svg) svg.style.display = "";
    }
  }
  const favicon = document.querySelector('link[rel="icon"]');
  if (favicon) favicon.href = icon || "logo.png";
  if (els.appIconPreview) els.appIconPreview.src = icon || "logo.png";
  if (els.appIconClearBtn) els.appIconClearBtn.disabled = !icon;
}

function paintAppearanceControls() {
  if (els.themePresetGrid) {
    els.themePresetGrid.querySelectorAll(".zq-theme-preset").forEach((button) => {
      const active = button.dataset.themePreset === settings.themePreset;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  const effective = effectiveThemeColors();
  const shown = {
    themeAccent: effective.accent,
    themeChatBg: effective.chatBg,
    themeAssistantBubble: effective.assistant,
    themeUserBubble: effective.user,
  };
  for (const binding of THEME_COLOR_BINDINGS) {
    const value = shown[binding.key];
    if (!isValidHexColor(value)) continue;
    const input = $(binding.input);
    if (input) input.value = value.toLowerCase();
    const hex = $(binding.hex);
    if (hex) hex.textContent = value.toUpperCase();
  }
  applyAppIcon();
}

function selectThemePreset(id) {
  if (id !== THEME_CUSTOM) {
    const preset = THEME_PRESETS[id];
    if (!preset) return;
    settings.themePreset = id;
    Object.assign(settings, themePresetValues(id));
    saveSettings();
    applyAppearance();
    paintAppearanceControls();
    settingsChanged();
    toast(`Tema: ${preset.label}`);
    return;
  }
  if (settings.themePreset !== THEME_CUSTOM) {
    const current = effectiveThemeColors();
    settings.themeAccent = current.accent;
    settings.themeChatBg = current.chatBg;
    settings.themeAssistantBubble = current.assistant;
    settings.themeUserBubble = current.user;
  }
  settings.themePreset = THEME_CUSTOM;
  saveSettings();
  applyAppearance();
  paintAppearanceControls();
  settingsChanged();
  toast("Tema personalizado: elige tus colores.");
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
  const sx = (width - side) / 2;
  const sy = (height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas.toDataURL("image/png");
}

function initAppearanceControls() {
  if (els.themePresetGrid && !els.themePresetGrid.dataset.ready) {
    // Muestra los temas nuevos; si hay uno antiguo guardado, también aparece.
    const ids = [...THEME_VISIBLE];
    if (THEME_PRESETS[settings.themePreset] && !ids.includes(settings.themePreset)) ids.push(settings.themePreset);
    const buttons = ids.map((id) => {
      const preset = THEME_PRESETS[id];
      return (
        `<button type="button" class="zq-theme-preset" data-theme-preset="${id}" aria-pressed="false">` +
        `<span class="zq-theme-swatch" style="background: linear-gradient(135deg, ${preset.accent}, ${preset.chatBg})"></span>` +
        `<span>${preset.label}</span></button>`
      );
    });
    buttons.push(
      `<button type="button" class="zq-theme-preset" data-theme-preset="${THEME_CUSTOM}" aria-pressed="false">` +
        `<span class="zq-theme-swatch is-custom"></span><span>Personalizado</span></button>`,
    );
    els.themePresetGrid.innerHTML = buttons.join("");
    els.themePresetGrid.dataset.ready = "1";
    els.themePresetGrid.querySelectorAll("[data-theme-preset]").forEach((button) => {
      button.addEventListener("click", () => selectThemePreset(button.dataset.themePreset));
    });
  }

  for (const binding of THEME_COLOR_BINDINGS) {
    const input = $(binding.input);
    if (!input) continue;
    input.addEventListener("input", () => {
      if (!isValidHexColor(input.value)) return;
      if (settings.themePreset !== THEME_CUSTOM) {
        const current = effectiveThemeColors();
        settings.themeAccent = current.accent;
        settings.themeChatBg = current.chatBg;
        settings.themeAssistantBubble = current.assistant;
        settings.themeUserBubble = current.user;
      }
      settings.themePreset = THEME_CUSTOM;
      settings[binding.key] = input.value.toLowerCase();
      saveSettings();
      applyAppearance();
      paintAppearanceControls();
      settingsChanged();
    });
  }

  if (els.themeResetBtn) {
    els.themeResetBtn.addEventListener("click", () => selectThemePreset(THEME_DEFAULT));
  }

  if (els.appIconChooseBtn && els.appIconInput) {
    els.appIconChooseBtn.addEventListener("click", () => els.appIconInput.click());
    els.appIconInput.addEventListener("change", async () => {
      const file = els.appIconInput.files?.[0];
      if (!file) return;
      try {
        const icon = await makeAppIcon(file);
        settings.appIcon = icon;
        saveSettings();
        applyAppIcon();
        paintAppearanceControls();
        settingsChanged();
        try {
          Promise.resolve(desktop?.appearanceSave?.({ iconDataUrl: icon })).catch(() => {});
        } catch {
          /* sin escritorio */
        }
        toast("Icono actualizado.");
      } catch (error) {
        toast(error?.message || "No se pudo usar esa imagen.", true);
      } finally {
        els.appIconInput.value = "";
      }
    });
  }

  if (els.appIconClearBtn) {
    els.appIconClearBtn.addEventListener("click", () => {
      if (!settings.appIcon) return;
      settings.appIcon = "";
      saveSettings();
      applyAppIcon();
      paintAppearanceControls();
      settingsChanged();
      try {
        Promise.resolve(desktop?.appearanceSave?.({ iconDataUrl: null })).catch(() => {});
      } catch {
        /* sin escritorio */
      }
      toast("Icono predeterminado restaurado.");
    });
  }

  paintAppearanceControls();
}

/* ---------------- Proveedores de IA (multi-proveedor) ---------------- */

const PROVIDER_IDS = ["gemini", "openai", "anthropic", "ollama", "custom"];
const PROVIDER_META = {
  gemini: { label: "Gemini (Google)", model: "gemini-3.5-flash-lite", endpoint: "" },
  openai: { label: "ChatGPT (OpenAI)", model: "gpt-4o-mini", endpoint: "https://api.openai.com/v1" },
  anthropic: { label: "Claude (Anthropic)", model: "claude-sonnet-4-5", endpoint: "https://api.anthropic.com/v1" },
  ollama: { label: "Ollama (modelos locales)", model: "", endpoint: "http://127.0.0.1:11434" },
  custom: { label: "Compatible OpenAI / endpoint propio", model: "", endpoint: "" },
};

/** Ollama funciona en local y no pide API Key. */
function providerNeedsKey(provider = settings.provider || "gemini") {
  return provider !== "ollama";
}

let providerStore = null;
let providerPersistTimer = null;
let providerDirty = false;

function freshProviderStore() {
  const providers = {};
  for (const id of PROVIDER_IDS) {
    providers[id] = {
      apiKey: "",
      endpoint: PROVIDER_META[id].endpoint,
      model: PROVIDER_META[id].model,
      temperature: 0.8,
      tone: "directo",
      lang: "es-ES",
    };
  }
  return { version: 1, active: "gemini", providers };
}

function activeProviderFields() {
  return {
    apiKey: settings.apiKey || "",
    endpoint: settings.endpoint || "",
    model: settings.model || "",
    temperature: Math.min(1.2, Math.max(0, Number(settings.temperature) || 0.8)),
    tone: settings.tone || "directo",
    lang: settings.lang || "es-ES",
  };
}

function syncActiveProviderFromSettings() {
  if (!providerStore) return;
  const id = PROVIDER_IDS.includes(providerStore.active) ? providerStore.active : "gemini";
  providerStore.active = id;
  providerStore.providers[id] = { ...providerStore.providers[id], ...activeProviderFields() };
  providerDirty = true;
  scheduleProviderSave();
}

function scheduleProviderSave() {
  if (!desktop?.providersSave) return;
  clearTimeout(providerPersistTimer);
  providerPersistTimer = setTimeout(() => flushProviderStore(), 350);
}

async function flushProviderStore() {
  clearTimeout(providerPersistTimer);
  providerPersistTimer = null;
  if (!providerDirty || !desktop?.providersSave || !providerStore) return;
  providerDirty = false;
  try {
    const result = await desktop.providersSave(providerStore);
    if (result?.ok && result.providers) {
      providerStore = { version: 1, active: result.active || providerStore.active, providers: result.providers };
    }
  } catch (error) {
    logUiError("proveedores", error);
  }
}

function applyActiveProviderToSettings() {
  const id = PROVIDER_IDS.includes(providerStore?.active) ? providerStore.active : "gemini";
  const cfg = providerStore.providers[id] || {};
  settings.provider = id;
  settings.apiKey = cfg.apiKey || "";
  settings.endpoint = cfg.endpoint || "";
  settings.model = cfg.model || PROVIDER_META[id].model || "";
  settings.temperature = Math.min(1.2, Math.max(0, Number(cfg.temperature) || 0.8));
  settings.tone = cfg.tone || "directo";
  settings.lang = cfg.lang || "es-ES";
}

function renderProviderControls() {
  if (!providerStore) return;
  const id = PROVIDER_IDS.includes(providerStore.active) ? providerStore.active : "gemini";
  const cfg = providerStore.providers[id] || {};
  const meta = PROVIDER_META[id];
  if (els.providerSelect) els.providerSelect.value = id;
  if (els.providerKey) els.providerKey.value = cfg.apiKey || "";
  if (els.providerEndpoint) els.providerEndpoint.value = cfg.endpoint || "";
  if (els.providerModel) els.providerModel.value = cfg.model || "";
  if (els.providerTemp) els.providerTemp.value = String(Number(cfg.temperature ?? 0.8));
  if (els.providerTempVal) els.providerTempVal.textContent = Number(cfg.temperature ?? 0.8).toFixed(1);
  if (els.providerTone) els.providerTone.value = cfg.tone || "directo";
  if (els.providerLang) els.providerLang.value = cfg.lang || "es-ES";
  if (els.providerBadge) els.providerBadge.textContent = meta.label;
  if (els.providerEndpoint) els.providerEndpoint.placeholder = meta.endpoint || "https://mi-servidor/v1";
  if (els.providerModel) {
    els.providerModel.placeholder = id === "ollama" ? "llama3.2, qwen2.5, mistral…" : meta.model || "nombre-del-modelo";
  }
  if (els.providerKey) els.providerKey.placeholder = id === "ollama" ? "Opcional en Ollama" : "Tu clave";
  if (els.providerHint) {
    els.providerHint.textContent =
      id === "ollama"
        ? "Ollama no necesita API Key. Indica la URL local (por defecto http://127.0.0.1:11434) y pulsa Guardar proveedor para cargar tus modelos instalados."
        : "Las claves se guardan cifradas en tu equipo y nunca se suben al repositorio.";
  }
}

async function initProviders() {
  let loaded = null;
  if (desktop?.providersLoad) {
    try {
      loaded = await desktop.providersLoad();
    } catch (error) {
      logUiError("proveedores", error);
    }
  }
  providerStore = loaded?.ok && loaded.providers
    ? { version: 1, active: loaded.active, providers: loaded.providers }
    : freshProviderStore();
  if (!PROVIDER_IDS.includes(providerStore.active)) providerStore.active = "gemini";
  const base = freshProviderStore();
  for (const id of PROVIDER_IDS) {
    providerStore.providers[id] = { ...base.providers[id], ...(providerStore.providers?.[id] || {}) };
  }
  // Migración: si aún no hay clave en el almacén cifrado, se usa la que ya estaba en Ajustes.
  const active = providerStore.active;
  const cfg = providerStore.providers[active];
  if (!cfg.apiKey && settings.apiKey && (settings.provider || "gemini") === active) cfg.apiKey = settings.apiKey;
  applyActiveProviderToSettings();
  saveSettings();
  renderProviderControls();
}

function updateModelSelectValue() {
  if (!els.modelSelect) return;
  const model = settings.model;
  if (model && !Array.from(els.modelSelect.options).some((option) => option.value === model)) {
    const option = document.createElement("option");
    option.value = model;
    option.textContent = model;
    els.modelSelect.append(option);
  }
  if (model) els.modelSelect.value = model;
}

async function switchProvider(id) {
  if (!providerStore || !PROVIDER_IDS.includes(id) || id === providerStore.active) return;
  syncActiveProviderFromSettings();
  providerStore.active = id;
  applyActiveProviderToSettings();
  saveSettings();
  renderProviderControls();
  els.apiKeyInput.value = settings.apiKey;
  if (els.endpointInput) els.endpointInput.value = settings.endpoint || "";
  if (els.toneSelect) els.toneSelect.value = settings.tone || "directo";
  els.tempInput.value = String(Math.min(1.2, Number(settings.temperature) || 0.8));
  els.tempValue.textContent = Number(settings.temperature || 0.8).toFixed(1);
  els.langInput.value = settings.lang;
  updateModelSelectValue();
  paintLangButtons();
  paintApiBadge();
  updateSpeakButton();
  await flushProviderStore();
  if (!providerNeedsKey(id) || settings.apiKey) await loadModels();
  updateModelSelectValue();
  renderProviderControls();
  await flushProviderStore();
  emitZoraq("zoraq:config-updated", { config: zoraqConfig() });
  toast(`Proveedor activo: ${PROVIDER_META[id].label}`);
}

function readProviderFieldsIntoUi() {
  return {
    key: els.providerKey?.value.trim() || "",
    endpoint: els.providerEndpoint?.value.trim() || "",
    model: els.providerModel?.value.trim() || "",
    temperature: Number(els.providerTemp?.value ?? settings.temperature) || 0.8,
    tone: els.providerTone?.value || "directo",
    lang: els.providerLang?.value || "es-ES",
  };
}

async function saveProviderFromCard() {
  if (!providerStore) return;
  const id = PROVIDER_IDS.includes(providerStore.active) ? providerStore.active : "gemini";
  const fields = readProviderFieldsIntoUi();
  settings.provider = id;
  settings.apiKey = fields.key;
  settings.endpoint = fields.endpoint;
  settings.model = fields.model || PROVIDER_META[id].model || "";
  settings.temperature = Math.min(1.2, Math.max(0, fields.temperature));
  settings.tone = fields.tone;
  settings.lang = fields.lang;
  saveSettings();
  els.apiKeyInput.value = settings.apiKey;
  if (els.endpointInput) els.endpointInput.value = settings.endpoint;
  if (els.toneSelect) els.toneSelect.value = settings.tone;
  els.tempInput.value = String(settings.temperature);
  els.tempValue.textContent = settings.temperature.toFixed(1);
  els.langInput.value = settings.lang;
  paintLangButtons();
  paintApiBadge();
  updateSpeakButton();
  updateModelSelectValue();
  renderProviderControls();
  await flushProviderStore();
  emitZoraq("zoraq:config-updated", { config: zoraqConfig() });
  toast("Proveedor guardado.");
  if (!providerNeedsKey(id) || settings.apiKey) {
    loadModels()
      .then(() => updateModelSelectValue())
      .catch((error) => logUiError("proveedores", error));
  }
}

/* ---------------- Actualizaciones ---------------- */

const UPDATE_URL_KEY = "zoraq.updateUrl";
let pendingUpdateAsset = null;

function initUpdater() {
  const urlInput = $("updateUrlInput");
  if (urlInput) {
    try {
      urlInput.value = localStorage.getItem(UPDATE_URL_KEY) || "";
    } catch {
      /* sin almacenamiento */
    }
    urlInput.addEventListener("change", () => {
      try {
        localStorage.setItem(UPDATE_URL_KEY, urlInput.value.trim());
      } catch {
        /* sin almacenamiento */
      }
      toast("URL de actualizaciones guardada.");
    });
  }

  const current = $("updateCurrent");
  if (desktop?.appVersion) {
    desktop
      .appVersion()
      .then((info) => {
        if (info?.ok && current) current.textContent = `Versión actual: v${info.version} (${info.platform}/${info.arch})`;
      })
      .catch(() => {});
  } else if (current) {
    current.textContent = "Solo app de escritorio";
  }

  const status = $("updateStatus");
  const notes = $("updateNotes");
  const installBtn = $("updateInstallBtn");
  const checkBtn = $("updateCheckBtn");
  if (status) status.textContent = "Pulsa «Buscar actualizaciones» para comprobar si hay una versión nueva.";

  checkBtn?.addEventListener("click", async () => {
    if (!desktop?.updaterCheck) {
      if (status) status.textContent = "Las actualizaciones solo están disponibles en la app de escritorio.";
      return;
    }
    const manifestUrl = urlInput?.value.trim() || "";
    pendingUpdateAsset = null;
    if (installBtn) installBtn.hidden = true;
    if (notes) {
      notes.hidden = true;
      notes.textContent = "";
    }
    if (status) status.textContent = "Comprobando actualizaciones…";
    checkBtn.disabled = true;
    try {
      const result = await desktop.updaterCheck({ manifestUrl });
      if (!result?.ok) throw new Error(result?.error || "No se pudo comprobar la actualización.");
      if (current && result.currentVersion) current.textContent = `Versión actual: v${result.currentVersion}`;
      if (!result.available) {
        if (status) status.textContent = `Estás en la última versión disponible (v${result.currentVersion}).`;
        return;
      }
      if (status) status.textContent = `Nueva versión disponible: v${result.latestVersion}`;
      if (notes && result.notes) {
        notes.textContent = result.notes;
        notes.hidden = false;
      }
      if (result.asset) {
        pendingUpdateAsset = result.asset;
        if (installBtn) installBtn.hidden = false;
      } else if (status) {
        status.textContent += ". Esta versión no trae archivo para tu sistema: descárgala desde la página de releases.";
      }
    } catch (error) {
      if (status) status.textContent = `Error al comprobar: ${error?.message || error}`;
    } finally {
      if (checkBtn) checkBtn.disabled = false;
    }
  });

  installBtn?.addEventListener("click", async () => {
    if (!desktop?.updaterDownload || !desktop?.updaterInstall) return;
    if (!pendingUpdateAsset?.url) {
      if (status) status.textContent = "No hay actualización lista para descargar.";
      return;
    }
    installBtn.disabled = true;
    try {
      if (status) status.textContent = "Descargando actualización…";
      const downloaded = await desktop.updaterDownload({ url: pendingUpdateAsset.url, name: pendingUpdateAsset.name });
      if (!downloaded?.ok) throw new Error(downloaded?.error || "No se pudo descargar la actualización.");
      if (status) status.textContent = "Descarga completada. Aplicando actualización…";
      const installed = await desktop.updaterInstall(downloaded.filePath);
      if (!installed?.ok) throw new Error(installed?.error || "No se pudo aplicar la actualización.");
      if (status) status.textContent = installed.message || "Actualización lista.";
      toast("Actualización descargada.");
    } catch (error) {
      if (status) status.textContent = `Error al actualizar: ${error?.message || error}`;
      toast("No se pudo actualizar.", true);
    } finally {
      installBtn.disabled = false;
    }
  });
}

/* ---------------- Contador diario de la API ---------------- */

/** Peticiones de hoy: se guardan en el equipo y se reinician cada día. */
function usageToday() {
  const today = new Date().toISOString().slice(0, 10);
  if (!settings.usage || settings.usage.date !== today) settings.usage = { date: today, count: 0 };
  return settings.usage;
}

function countApiCall() {
  const usage = usageToday();
  usage.count += 1;
  saveSettings();
  paintUsage();
}

function paintUsage() {
  const badge = els.usageBadge;
  if (!badge) return;
  const usage = usageToday();
  badge.textContent = `${usage.count} ${usage.count === 1 ? "petición" : "peticiones"}`;
  badge.classList.toggle("ok", usage.count > 0);
}

/* ---------------- Almacenamiento (IndexedDB) ---------------- */

const DB_NAME = "asistente-ia";
const STORE = "chats";
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    let request;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch {
          /* ya estaba cerrada */
        }
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      // No se cachea el fallo: el siguiente intento vuelve a abrir la base de datos.
      dbPromise = null;
      reject(request.error);
    };
  });
  return dbPromise;
}

async function dbAll() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

async function dbGet(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(id);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

async function dbPut(chat) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(chat);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("No se pudo guardar."));
    tx.onabort = () => reject(tx.error || new Error("Se canceló el guardado."));
  });
}

async function dbDelete(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("No se pudo borrar."));
    tx.onabort = () => reject(tx.error || new Error("Se canceló el borrado."));
  });
}

async function dbClear() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("No se pudo borrar."));
    tx.onabort = () => reject(tx.error || new Error("Se canceló el borrado."));
  });
}

/* ---------------- Estado ---------------- */

let chats = [];            // resumen: {id, title, createdAt, updatedAt, count}
let current = null;        // conversación abierta
let pendingFiles = [];     // adjuntos listos para enviar
let streaming = false;
let activeAbort = null;
let models = [];
let searchTerm = "";

let lastUiLog = { key: "", at: 0 };

/** Registra un error de la interfaz en el archivo de la app sin saturarlo ni lanzar otro error. */
function logUiError(scope, error) {
  const message = String(error?.message || error || "error").replace(/[\r\n]+/g, " ").slice(0, 500);
  const key = `${scope}:${message}`;
  const now = Date.now();
  if (key === lastUiLog.key && now - lastUiLog.at < 5000) return;
  lastUiLog = { key, at: now };
  try {
    console.error(`[${scope}]`, error);
  } catch {
    /* consola no disponible */
  }
  try {
    const pending = desktop?.writeLog?.(scope, message);
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch {
    /* sin registro */
  }
}

window.addEventListener("unhandledrejection", (event) => {
  logUiError("ui", event.reason);
});
window.addEventListener("error", (event) => {
  logUiError("ui", event.error || event.message);
});

const uid = () =>
  (crypto.randomUUID && crypto.randomUUID()) || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function emptyChat() {
  return { id: uid(), title: "Nuevo chat", createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
}

/* ---------------- Markdown sencillo ---------------- */

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  out = out.replace(/(\*\*|__)([^*_]+)\1/g, "<strong>$2</strong>");
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return out;
}

function renderMarkdown(text) {
  const codes = [];
  const src = String(text).replace(/```([\w+#.-]*)\r?\n?([\s\S]*?)(?:```|$)/g, (_m, _lang, code) => {
    codes.push(code.replace(/\n$/, ""));
    return `@@CODE${codes.length - 1}@@`;
  });

  const lines = src.split(/\r?\n/);
  let out = "";
  let paragraph = [];
  let list = "";

  const flushParagraph = () => {
    if (paragraph.length) {
      out += `<p>${inline(paragraph.join(" "))}</p>`;
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      out += `<ul>${list}</ul>`;
      list = "";
    }
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    const codeRef = line.trim().match(/^@@CODE(\d+)@@$/);
    if (codeRef) {
      flushParagraph();
      flushList();
      out += `<pre><code>${escapeHtml(codes[Number(codeRef[1])] ?? "")}</code></pre>`;
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = line.match(/^\s{0,3}(#{1,4})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const level = Math.min(heading[1].length + 2, 6);
      out += `<h${level}>${inline(heading[2])}</h${level}>`;
      continue;
    }
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    if (bullet) {
      flushParagraph();
      list += `<li>${inline(bullet[1])}</li>`;
      continue;
    }
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (numbered) {
      flushParagraph();
      list += `<li>${inline(numbered[1])}</li>`;
      continue;
    }
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();

  return out.replace(/@@CODE(\d+)@@/g, (_m, index) => `<pre><code>${escapeHtml(codes[Number(index)] ?? "")}</code></pre>`);
}

/* ---------------- Conversaciones ---------------- */

function chatSummary(chat) {
  return { id: chat.id, title: chat.title, createdAt: chat.createdAt, updatedAt: chat.updatedAt };
}

function titleFrom(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "Chat con archivos";
  return clean.length > 46 ? `${clean.slice(0, 46)}…` : clean;
}

async function refreshChatList() {
  try {
    const stored = await dbAll();
    chats = stored
      .map((chat) => chatSummary(chat))
      .filter((chat) => chat.id && typeof chat.updatedAt === "number")
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (error) {
    logUiError("historial", error);
  }
  renderChatList();
}

/** Actualiza la lista visible sin volver a leer todas las conversaciones de disco. */
function upsertChatSummary(chat) {
  const summary = chatSummary(chat);
  chats = [summary, ...chats.filter((item) => item.id !== summary.id)].sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );
  renderChatList();
}

function renderChatList() {
  els.chatList.innerHTML = "";
  const visible = chats.filter((chat) =>
    !searchTerm || chat.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "chat-list-empty";
    empty.textContent = searchTerm ? "Sin resultados." : "Aún no hay conversaciones.";
    els.chatList.append(empty);
    return;
  }

  for (const chat of visible) {
    const row = document.createElement("div");
    row.className = `chat-item${current && current.id === chat.id ? " active" : ""}`;
    row.setAttribute("role", "button");
    row.tabIndex = 0;

    const title = document.createElement("span");
    title.className = "chat-item-title";
    title.textContent = chat.title;

    const del = document.createElement("button");
    del.className = "chat-item-del";
    del.title = "Borrar conversación";
    del.setAttribute("aria-label", "Borrar conversación");
    del.textContent = "✕";

    const open = () => openChat(chat.id);
    row.addEventListener("click", (event) => {
      if (event.target === del) return;
      open();
    });
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
    row.addEventListener("dblclick", (event) => {
      if (event.target === del) return;
      renameChat(chat.id);
    });
    del.addEventListener("click", async (event) => {
      event.stopPropagation();
      await removeChat(chat.id);
    });

    row.append(title, del);
    els.chatList.append(row);
  }
}

async function openChat(id) {
  let chat = null;
  try {
    chat = await dbGet(id);
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo abrir la conversación.", true);
    return;
  }
  if (!chat || !Array.isArray(chat.messages)) return;
  if (streaming) stopStreaming();
  if (listening) {
    if (recorder) discardRecording = true;
    stopVad();
    stopListening();
  }
  current = chat;
  pendingFiles = [];
  renderAttachments();
  renderMessages();
  renderChatList();
  setChatTitle(chat.title);
  els.input.value = "";
  autosize();
  updateWelcome();
  closeSidebarOnMobile();
  scrollToBottom(true);
}

async function removeChat(id) {
  if (!confirm("¿Borrar esta conversación?")) return;
  try {
    await dbDelete(id);
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo borrar la conversación.", true);
    return;
  }
  chats = chats.filter((item) => item.id !== id);
  if (current && current.id === id) {
    stopStreaming();
    current = null;
    pendingFiles = [];
    renderAttachments();
    renderMessages();
    setChatTitle("Nuevo chat");
    updateWelcome();
  }
  renderChatList();
}

async function renameChat(id) {
  let chat = null;
  try {
    chat = await dbGet(id);
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo renombrar la conversación.", true);
    return;
  }
  if (!chat) return;
  const next = prompt("Nuevo nombre:", chat.title);
  const title = (next ?? "").trim();
  if (!title) return;
  chat.title = title;
  chat.updatedAt = Date.now();
  try {
    await dbPut(chat);
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo renombrar la conversación.", true);
    return;
  }
  if (current && current.id === id) {
    current.title = title;
    setChatTitle(title);
  }
  upsertChatSummary(chat);
}

async function persistCurrent() {
  if (!current) return;
  if (settings.saveHistory === false) return;
  current.updatedAt = Date.now();
  try {
    await dbPut(current);
    upsertChatSummary(current);
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo guardar la conversación.", true);
  }
}

function startNewChat() {
  if (liveMode) stopLiveMode();
  if (uiMode === "settings") closeSettings();
  stopStreaming();
  if (listening) {
    if (recorder) discardRecording = true;
    stopVad();
    stopListening();
  }
  resetWebSearch();
  current = emptyChat();
  pendingFiles = [];
  setChatTitle("Nuevo chat");
  els.input.value = "";
  autosize();
  renderAttachments();
  renderMessages();
  renderChatList();
  updateWelcome();
  closeSidebarOnMobile();
  els.input.focus();
}

function setChatTitle(title) {
  if (!els.chatTitle) return;
  const text = String(title || "Nuevo chat");
  els.chatTitle.textContent = text;
  els.chatTitle.hidden = text === "Nuevo chat";
}

/* ---------------- Mensajes en pantalla ---------------- */

function updateWelcome() {
  paintViews();
}

function fileTag(attachment) {
  const isImage = attachment.kind === "image";
  if (isImage) {
    const img = document.createElement("img");
    img.className = "thumb";
    img.alt = attachment.name;
    img.src = attachment.preview || `data:${attachment.mimeType};base64,${attachment.data}`;
    return img;
  }
  const tag = document.createElement("div");
  tag.className = "file-tag";
  tag.textContent = `📄 ${attachment.name}`;
  return tag;
}

function buildMessageEl(message) {
  const wrapper = document.createElement("div");
  wrapper.className = `msg ${message.role === "assistant" ? "assistant" : "user"}`;
  wrapper.dataset.id = message.id;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  if (message.role === "assistant") {
    const mark = document.createElement("img");
    mark.src = settings.appIcon || "logo-z.png";
    mark.alt = "";
    avatar.append(mark);
  }

  const body = document.createElement("div");
  body.className = "msg-body";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  for (const attachment of message.attachments ?? []) {
    try {
      bubble.append(fileTag(attachment));
    } catch {
      /* adjunto ilegible: se ignora */
    }
  }

  if (message.text) {
    if (message.role === "assistant") {
      bubble.innerHTML = renderMarkdown(message.text);
    } else {
      const p = document.createElement("p");
      p.style.whiteSpace = "pre-wrap";
      p.textContent = message.text;
      bubble.append(p);
    }
  }

  if (Array.isArray(message.results) && message.results.length) {
    bubble.append(buildResultsEl(message.results));
  }

  if (Array.isArray(message.sources) && message.sources.length) {
    bubble.append(buildSourcesEl(message.sources));
  }

  body.append(bubble);

  if (message.role === "assistant" && message.text) {
    body.append(buildActions(message));
  }

  if (message.role === "assistant") wrapper.append(avatar);
  wrapper.append(body);
  return wrapper;
}

function buildActions(message) {
  const actions = document.createElement("div");
  actions.className = "msg-actions";

  const copy = document.createElement("button");
  copy.className = "mini-btn";
  copy.textContent = "Copiar";
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      toast("Copiado.");
    } catch {
      toast("No se pudo copiar.", true);
    }
  });

  const speak = document.createElement("button");
  speak.className = "mini-btn";
  speak.textContent = "Escuchar";
  speak.addEventListener("click", () => speakText(message.text));

  const copyMd = document.createElement("button");
  copyMd.className = "mini-btn";
  copyMd.textContent = "Copiar Markdown";
  copyMd.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      toast("Respuesta copiada en Markdown.");
    } catch {
      toast("No se pudo copiar.", true);
    }
  });

  const save = document.createElement("button");
  save.className = "mini-btn";
  save.textContent = "Guardar .md";
  save.addEventListener("click", () => saveMessageAsFile(message));

  actions.append(copy, copyMd, save, speak);
  return actions;
}

/** Muestra qué archivos locales aportaron contexto a la respuesta. */
function buildSourcesEl(sources) {
  const wrap = document.createElement("div");
  wrap.className = "msg-sources";

  const label = document.createElement("span");
  label.className = "msg-sources-label";
  label.textContent = "Contexto:";
  wrap.append(label);

  for (const source of sources) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "source-chip";
    chip.textContent = `${source.isDir ? "📁" : "📄"} ${source.name || source.path || "archivo"}`;
    chip.title = source.path || source.name || "";
    if (source.path && desktop) {
      chip.addEventListener("click", async () => {
        const result = await desktop.openPath(source.path);
        if (result && result.ok === false) toast(result.error || "No se pudo abrir.", true);
      });
    }
    wrap.append(chip);
  }
  return wrap;
}

function renderMessages() {
  // Un solo fragmento: menos repintados cuando la conversación es larga.
  const fragment = document.createDocumentFragment();
  for (const message of current?.messages ?? []) {
    fragment.append(buildMessageEl(message));
  }
  els.messages.replaceChildren(fragment);
  updateWelcome();
}

function appendMessage(message) {
  const el = buildMessageEl(message);
  els.messages.append(el);
  updateWelcome();
  els.welcome.hidden = true;
  els.messages.style.display = "flex";
  return el;
}

function scrollToBottom(force = false) {
  const box = els.messages.closest(".zoraq-body") || els.messages;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
  if (force || nearBottom) box.scrollTop = box.scrollHeight;
}

/* ---------------- Órdenes locales rápidas (sin IA) ---------------- */

/** Texto plano: minúsculas y sin tildes, para comparar frases. */
function flatText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Frases cortas que se resuelven en el equipo, sin llamar a Gemini.
 * Devuelve la respuesta para el chat, o null si hay que preguntar a la IA.
 */
async function runLocalCommand(text) {
  if (!desktop) return null;
  const value = flatText(text);
  if (!value || value.length > 70) return null;

  if (/^(cierra|cerrar|oculta|ocultar) (el |la )?(chat|modo en vivo|live)$/.test(value)) {
    closeQuick();
    stopLiveMode();
    desktop.closeChat();
    return "Chat cerrado.";
  }

  if (/^(silencia|silenciar|mutea|mute) (el |la )?(micro|microfono)$/.test(value)) {
    if (!liveMode) return null;
    if (!liveMuted) toggleLiveMute();
    return "Micrófono silenciado.";
  }

  if (/^(silencia|silenciar|mutea|mute)( el sonido| el audio| el volumen)?$/.test(value)) {
    const result = await desktop.setVolume("mute");
    return result?.ok ? "Sonido silenciado." : "No pude silenciar el sonido.";
  }

  if (
    /^(sube|subir|aumenta|aumentar)( el)? (volumen|sonido|audio)$/.test(value) ||
    /^(volumen|sonido|audio) (arriba|\+)$/.test(value)
  ) {
    const result = await desktop.setVolume("up");
    return result?.ok ? "Volumen más alto." : "No pude cambiar el volumen.";
  }

  if (
    /^(baja|bajar|reduce|reducir)( el)? (volumen|sonido|audio)$/.test(value) ||
    /^(volumen|sonido|audio) (abajo|-)$/.test(value)
  ) {
    const result = await desktop.setVolume("down");
    return result?.ok ? "Volumen más bajo." : "No pude cambiar el volumen.";
  }

  if (
    /^(haz|hazme|toma|tomar|saca|sacar) (una )?(captura|foto de la pantalla|pantallazo)$/.test(value) ||
    /^captura( de pantalla)?$/.test(value)
  ) {
    await captureScreen("full");
    return "Captura añadida al mensaje.";
  }

  return null;
}

/* ---------------- Enviar y recibir ---------------- */

async function sendMessage(textOverride) {
  if (streaming) return;

  const text = (textOverride ?? els.input.value).trim();
  if (!text && pendingFiles.length === 0) return;
  emitZoraq("zoraq:send-message", { message: text, config: zoraqConfig() });

  // Órdenes sobre el equipo: se resuelven sin IA y sin clave.
  const fileCommand = desktop && pendingFiles.length === 0 ? parseFileCommand(text) : null;
  const appName = desktop && pendingFiles.length === 0 ? appQuery(text) : "";
  let localText = null;
  if (desktop && pendingFiles.length === 0) {
    try {
      localText = await runLocalCommand(text);
    } catch (error) {
      logUiError("orden local", error);
    }
  }

  if ((settings.provider || "gemini") === "ollama" && !settings.model) {
    toast("Elige un modelo local de Ollama en Ajustes → Proveedores de IA.", true);
    openSettings();
    return;
  }
  if (!localText && !fileCommand && !appName && providerNeedsKey() && !settings.apiKey) {
    toast("Añade tu clave de API para empezar.", true);
    openSettings();
    return;
  }

  if (!current) current = emptyChat();

  const message = {
    id: uid(),
    role: "user",
    text,
    attachments: pendingFiles.map((file) => ({ ...file })),
    ts: Date.now(),
  };

  current.messages.push(message);
  if (current.messages.filter((m) => m.role === "user").length === 1) {
    current.title = titleFrom(text || pendingFiles[0]?.name);
    setChatTitle(current.title);
  }

  els.input.value = "";
  pendingFiles = [];
  autosize();
  renderAttachments();
  renderMessages();
  scrollToBottom(true);

  // «Silencia», «sube el volumen», «haz una captura»: respuesta inmediata, sin esperar a disco.
  if (localText) {
    localReply(localText);
    if (settings.speakReplies || liveMode) speakText(localText);
    return;
  }

  // «Abre Steam», «lanza Discord»: primero se busca la app en el equipo.
  if (appName) {
    let opened = null;
    try {
      opened = await desktop.openAppByName(appName);
    } catch (error) {
      logUiError("sistema", error);
    }
    if (opened?.ok) {
      localReply(`Abriendo «${opened.name}».`);
      return;
    }
    if (providerNeedsKey() && !settings.apiKey) {
      localReply(`No encuentro «${appName}». Prueba con el nombre exacto del programa.`);
      return;
    }
  }

  if (fileCommand) {
    await handleFileCommand(fileCommand);
    return;
  }
  await persistCurrent();
  await requestReply();
}

/** Respuesta que no viene de la IA (abrir apps, por ejemplo). */
function localReply(text) {
  if (!current) current = emptyChat();
  const reply = { id: uid(), role: "assistant", text, ts: Date.now() };
  current.messages.push(reply);
  const el = appendMessage(reply);
  el.querySelector(".msg-body")?.append(buildActions(reply));
  persistCurrent();
  scrollToBottom(true);
}

/* «Abre Steam» sin confundirlo con «abre la carpeta de fotos». */
function appQuery(rawText) {
  const text = String(rawText || "").trim();
  if (!text || text.length > 60) return "";
  const match = text.match(
    /^(?:abre|abrir|ábreme|abreme|lanza|lanzar|inicia|arranca|ejecuta)\s+(?:la\s+|el\s+|mi\s+|la\s+app\s+|la\s+aplicación\s+|el\s+programa\s+)?(.+?)[.!?]*$/i,
  );
  if (!match) return "";
  const name = match[1].trim();
  if (!name || name.length > 40) return "";
  if (/^(carpeta|archivo|documento|foto|fotos|imagen|imagenes|imágenes|descarga|descargas|escritorio|documentos|musica|música|videos|vídeos)\b/i.test(name)) {
    return "";
  }
  return name;
}

/* ---------------- Órdenes sobre archivos ---------------- */

const FILE_RULES = [
  {
    type: "folder",
    re: /^(?:abre|abrir|ábreme|abreme|muéstrame|muestrame)\s+(?:la\s+)?(?:carpeta|directorio)\s+(?:de\s+|del\s+|la\s+de\s+)?(.+)$/i,
  },
  { type: "open", re: /^(?:abre|abrir|ábreme|abreme)\s+(?:el\s+archivo\s+|el\s+|la\s+)?(.+)$/i },
  {
    type: "search",
    re: /^(?:busca|buscar|encuentra|encontrar|localiza|dónde está|donde esta|dónde están|donde estan)\s+(?:el|la|los|las|mi|mis|un|una|unos|unas)?\s*(.+)$/i,
  },
];

function parseFileCommand(rawText) {
  const text = String(rawText || "").trim();
  if (!text || text.length > 140) return null;

  for (const rule of FILE_RULES) {
    const match = text.match(rule.re);
    if (!match) continue;
    const query = match[1].replace(/[¿?¡!.,;]+$/g, "").trim();
    if (query.length >= 2) return { type: rule.type, query };
  }
  return null;
}

function buildResultsEl(items) {
  const list = document.createElement("div");
  list.className = "file-results";

  for (const item of items) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "file-result";
    row.title = item.path;

    const icon = document.createElement("span");
    icon.className = "file-icon";
    icon.textContent = item.isDir ? "📁" : "📄";

    const info = document.createElement("span");
    info.className = "file-info";
    const name = document.createElement("span");
    name.className = "file-name";
    name.textContent = item.name;
    const folder = document.createElement("span");
    folder.className = "file-path";
    folder.textContent = item.path;
    info.append(name, folder);

    const action = document.createElement("span");
    action.className = "file-action";
    action.textContent = item.isDir ? "Abrir" : "Ver";

    row.append(icon, info, action);
    row.addEventListener("click", async () => {
      const result = await desktop?.openPath(item.path);
      if (result && result.ok === false) toast(result.error || "No se pudo abrir.", true);
    });
    list.append(row);
  }

  return list;
}

async function handleFileCommand(command) {
  const chat = current;
  if (!chat) return;
  const reply = { id: uid(), role: "assistant", text: "", results: [], ts: Date.now() };
  chat.messages.push(reply);
  const el = appendMessage(reply);
  const bubble = el.querySelector(".bubble");
  bubble.innerHTML =
    '<span class="thinking"><span class="thinking-dots"><i></i><i></i><i></i></span>Buscando en tu equipo…</span>';

  let data = null;
  try {
    data = await desktop.searchFiles(command.query, {
      foldersOnly: command.type === "folder",
      limit: 12,
    });
  } catch (error) {
    logUiError("búsqueda", error);
    data = { ok: false, error: error?.message || "No se pudo buscar." };
  }

  let text = "";
  let results = [];

  if (!data?.ok) {
    text = `⚠︎ No pude buscar: ${data?.error || "error desconocido"}`;
  } else {
    results = Array.isArray(data.results) ? data.results : [];
    if (results.length === 0) {
      text =
        command.type === "folder"
          ? `No encuentro ninguna carpeta con «${command.query}».`
          : `No encuentro nada con «${command.query}».`;
    } else if (command.type === "folder" || command.type === "open") {
      const first = results[0];
      const opened = await desktop.openPath(first.path);
      text = opened?.ok
        ? `Te abro ${first.isDir ? "la carpeta" : "el archivo"} «${first.name}».`
        : `Encontré «${first.name}», pero no pude abrirlo.`;
      results = results.slice(1, 8);
    } else {
      text = `He encontrado ${results.length} ${results.length === 1 ? "resultado" : "resultados"} con «${command.query}»:`;
    }
  }

  reply.text = text;
  reply.results = results.slice(0, 10);
  reply.sources = reply.results.map((item) => ({ name: item.name, path: item.path, isDir: item.isDir }));
  bubble.innerHTML = renderMarkdown(text);
  if (reply.results.length) bubble.append(buildResultsEl(reply.results));
  if (reply.sources.length) bubble.append(buildSourcesEl(reply.sources));
  el.querySelector(".msg-body")?.append(buildActions(reply));

  if (current === chat) {
    await persistCurrent();
    scrollToBottom(true);
  } else {
    chat.updatedAt = Date.now();
    try {
      await dbPut(chat);
    } catch (error) {
      logUiError("historial", error);
    }
  }
}

function payloadMessages() {
  // Presupuesto para adjuntos: los antiguos se sueltan para no pasar el límite de la API.
  let budget = 18_000_000; // caracteres de base64 (~13 MB)
  const kept = new Map();
  for (let i = current.messages.length - 1; i >= 0; i--) {
    const message = current.messages[i];
    const files = [];
    for (const file of message.attachments ?? []) {
      if ((file.data?.length ?? 0) > budget) continue;
      budget -= file.data.length;
      files.push({ mimeType: file.mimeType, data: file.data });
    }
    kept.set(message.id, files);
  }

  return current.messages
    .filter((message) => message.text || (message.attachments ?? []).length)
    .map((message) => ({
      role: message.role,
      text: message.text || "",
      attachments: kept.get(message.id) ?? [],
    }));
}

/* Transporte del chat: por IPC en la app de escritorio, por HTTP en el navegador. */

function runChat(payload, handlers) {
  return desktop ? runChatDesktop(payload, handlers) : runChatHttp(payload, handlers);
}

async function runChatHttp(payload, handlers) {
  const controller = new AbortController();
  activeAbort = () => controller.abort();

  let response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new Error(`No se pudo conectar con el asistente: ${error.message}`);
  }

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      /* respuesta sin JSON */
    }
    throw new Error(message);
  }

  await consumeSSE(response.body.getReader(), handlers);
}

async function consumeSSE(reader, handlers) {
  const decoder = new TextDecoder();
  let buffer = "";

  const handleLine = (rawLine) => {
    const line = String(rawLine).trim();
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;

    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (parsed.error) throw new Error(parsed.error.message || "Error de la IA");

    const candidate = parsed.candidates?.[0];
    let text = "";
    for (const part of candidate?.content?.parts ?? []) {
      if (part.thought) continue;
      if (typeof part.text === "string") text += part.text;
    }
    if (text) handlers.onText(text);
    if (candidate?.finishReason && candidate.finishReason !== "STOP") handlers.onFinish(candidate.finishReason);
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        handleLine(line);
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) handleLine(buffer);
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* ya cerrado */
    }
  }
}

function runChatDesktop(payload, handlers) {
  return new Promise((resolve, reject) => {
    let stream = null;
    let abortRequested = false;

    activeAbort = () => {
      abortRequested = true;
      stream?.abort();
    };

    desktop
      .startChat(payload, {
        onChunk: (text, reason) => {
          if (text) handlers.onText(text);
          if (reason) handlers.onFinish(reason);
        },
        onError: (message) => reject(new Error(message || "Error de la IA")),
        onEnd: (aborted) => {
          if (aborted || abortRequested) {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          } else {
            resolve();
          }
        },
      })
      .then((handle) => {
        stream = handle;
        if (abortRequested) handle.abort();
      })
      .catch((error) => reject(error));
  });
}

async function requestReply() {
  const chat = current;
  if (!chat) return;

  streaming = true;
  setSendState(true);
  if (liveMode) updateLiveText("Pensando…");

  const reply = { id: uid(), role: "assistant", text: "", ts: Date.now() };
  chat.messages.push(reply);
  const el = appendMessage(reply);
  const bubble = el.querySelector(".bubble");
  bubble.innerHTML =
    '<span class="thinking"><span class="thinking-dots"><i></i><i></i><i></i></span>Zoraq está pensando…</span>';

  let full = "";
  let finishReason = "";
  let failure = "";
  let paintTimer = null;
  let lastPaint = 0;
  const PAINT_MS = 70;

  const paintStream = () => {
    paintTimer = null;
    if (!bubble.isConnected) return;
    lastPaint = performance.now();
    bubble.classList.add("cursor");
    bubble.innerHTML = renderMarkdown(full);
    scrollToBottom();
  };

  // Repinta como mucho cada 70 ms: las respuestas largas no saturan el hilo gráfico.
  const schedulePaint = () => {
    if (paintTimer) return;
    const wait = Math.max(0, PAINT_MS - (performance.now() - lastPaint));
    paintTimer = setTimeout(paintStream, wait);
  };

  const payload = {
    apiKey: settings.apiKey,
    model: settings.model || models[0]?.id || FALLBACK_MODELS[0],
    system: `${settings.systemPrompt}${toneRule(settings.tone)}${MULTILINGUAL_RULE}`,
    temperature: settings.temperature,
    endpoint: settings.endpoint || "",
    provider: settings.provider || "gemini",
    messages: payloadMessages(),
    webSearch: webSearchOn,
  };

  try {
    countApiCall();
    await runChat(payload, {
      onText: (text) => {
        full += text;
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
    streaming = false;
    activeAbort = null;
    setSendState(false);
    bubble.classList.remove("cursor");
    // La búsqueda web vale solo para el mensaje que se acaba de enviar.
    resetWebSearch();
  }

  const cleaned = full.trim();

  if (cleaned) {
    reply.text = cleaned;
    if (current === chat) {
      bubble.innerHTML = renderMarkdown(cleaned);
      if (finishReason === "MAX_TOKENS") {
        const note = document.createElement("p");
        note.className = "file-tag";
        note.textContent = "Respuesta cortada por longitud. Pide “continúa” para seguir.";
        bubble.append(note);
      }
    }
  } else if (!failure && finishReason) {
    failure = finishReasonMessage(finishReason);
  }

  if (!reply.text) {
    chat.messages = chat.messages.filter((message) => message.id !== reply.id);
    if (current !== chat) return; // la persona cambió de conversación: nada que pintar
    if (failure) {
      const nice = friendlyError(failure);
      bubble.innerHTML = `<p style="color:var(--danger)">⚠︎ ${escapeHtml(nice)}</p>`;
      logUiError("chat", failure);
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "mini-btn";
      retry.textContent = "Reintentar";
      retry.addEventListener("click", (event) => {
        if (streaming) {
          toast("Espera a que termine la respuesta actual.", true);
          return;
        }
        if (current !== chat) return;
        event.currentTarget.closest(".msg")?.remove();
        regenerate();
      });
      const actions = document.createElement("div");
      actions.className = "msg-actions";
      if (providerNeedsKey() && !settings.apiKey) {
        const openKey = document.createElement("button");
        openKey.type = "button";
        openKey.className = "mini-btn";
        openKey.textContent = "Añadir clave";
        openKey.addEventListener("click", openSettings);
        actions.append(openKey);
      }
      actions.append(retry);
      el.querySelector(".msg-body")?.append(actions);
    } else {
      bubble.innerHTML = `<p style="color:var(--text-soft)">(Sin respuesta)</p>`;
    }
    await persistCurrent();
    if (liveMode && current === chat) {
      updateLiveText("Te escucho otra vez…");
      scheduleLiveListen(1400);
    }
    scrollToBottom(true);
    return;
  }

  const lastUser = [...chat.messages].reverse().find((message) => message.role === "user");
  if (lastUser?.attachments?.length) {
    reply.sources = lastUser.attachments.map((file) => ({ name: file.name }));
    if (current === chat) el.querySelector(".bubble")?.append(buildSourcesEl(reply.sources));
  }

  if (current === chat) {
    el.querySelector(".msg-body")?.append(buildActions(reply));
    await persistCurrent();
    if (liveMode) updateLiveText("Hablando…");
    if (settings.speakReplies || liveMode) speakText(reply.text);
    scrollToBottom(true);
  } else if (chats.some((item) => item.id === chat.id)) {
    // La conversación ya no está en pantalla pero sigue existiendo: se guarda sin tocar la UI.
    chat.updatedAt = Date.now();
    try {
      await dbPut(chat);
    } catch (error) {
      logUiError("historial", error);
    }
  }
}

async function regenerate() {
  if (streaming || !current) return;
  let lastUser = -1;
  for (let i = current.messages.length - 1; i >= 0; i--) {
    if (current.messages[i].role === "user") {
      lastUser = i;
      break;
    }
  }
  if (lastUser === -1) return;
  current.messages = current.messages.slice(0, lastUser + 1);
  renderMessages();
  await persistCurrent();
  await requestReply();
}

function stopStreaming() {
  if (activeAbort) activeAbort();
}

function setSendState(busy) {
  els.sendBtn.classList.toggle("stop", busy);
  els.sendBtn.title = busy ? "Detener" : "Enviar";
  els.sendBtn.setAttribute("aria-label", busy ? "Detener" : "Enviar");
  els.sendBtn.innerHTML = busy
    ? '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12l16-8-5.5 16-3.2-6.3L4 12z" fill="currentColor"/></svg>';
}

/* ---------------- Adjuntos ---------------- */

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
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

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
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
    const dataUrl = await readAsDataURL(file);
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
    const dataUrl = await readAsDataURL(file);
    return { kind: "pdf", mimeType: "application/pdf", name, data: dataUrl.split(",")[1] ?? "", preview: null };
  }

  if (needsExtract && desktop?.extractFile) {
    if (file.size > 12 * 1024 * 1024) throw new Error(`${name}: el archivo es muy grande (máximo 12 MB).`);
    const dataUrl = await readAsDataURL(file);
    const result = await desktop.extractFile({ name, data: dataUrl.split(",")[1] ?? "" });
    if (!result?.ok) throw new Error(`${name}: ${result?.error || "no se pudo leer."}`);
    const body = `Contenido de ${name}:\n\n${result.text}${result.truncated ? "\n\n[contenido recortado]" : ""}`;
    return {
      kind: "text",
      mimeType: "text/plain",
      name,
      data: bytesToBase64(new TextEncoder().encode(body)),
      preview: null,
    };
  }

  if (isText) {
    if (file.size > 2 * 1024 * 1024) throw new Error(`${name}: el archivo de texto es muy grande (máximo 2 MB).`);
    const text = await file.text();
    return {
      kind: "text",
      mimeType: "text/plain",
      name,
      data: bytesToBase64(new TextEncoder().encode(text)),
      preview: null,
    };
  }

  throw new Error(
    `${name}: no sé leer este tipo de archivo. Prueba con texto, código, PDF, imagen, .docx o .xlsx.`,
  );
}

async function addFiles(fileList) {
  for (const file of fileList) {
    try {
      pendingFiles.push(await prepareFile(file));
    } catch (error) {
      toast(error.message || String(error), true);
    }
  }
  renderAttachments();
  els.input.focus();
}

function renderAttachments() {
  els.attachments.innerHTML = "";
  pendingFiles.forEach((file, index) => {
    const chip = document.createElement("div");
    chip.className = "attach-chip";

    if (file.kind === "image" && file.preview) {
      const img = document.createElement("img");
      img.src = file.preview;
      img.alt = file.name;
      chip.append(img);
    } else {
      const icon = document.createElement("span");
      icon.textContent = "📄";
      chip.append(icon);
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
    els.attachments.append(chip);
  });
}

/* ---------------- Voz ---------------- */

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

function canSpeak() {
  return typeof window.speechSynthesis !== "undefined";
}

let voices = [];

function loadVoices() {
  if (desktop) {
    desktop
      .listVoices()
      .then((result) => {
        voices = (result?.voices ?? []).map((voice) => ({
          id: voice.id || voice.name,
          name: voice.name,
          lang: voice.lang || "",
          engine: voice.engine || "sapi",
        }));
        fillVoiceSelect();
      })
      .catch(() => {});
    return;
  }
  if (!canSpeak()) return;
  voices = (window.speechSynthesis.getVoices() ?? []).map((voice) => ({
    id: voice.name,
    name: voice.name,
    lang: voice.lang,
    engine: "browser",
    raw: voice,
  }));
  fillVoiceSelect();
}

function fillVoiceSelect() {
  const select = els.voiceInput;
  if (!select) return;
  const previous = settings.voiceName;
  select.innerHTML = "";

  const auto = document.createElement("option");
  auto.value = "";
  auto.textContent = "Automática (neuronal si hay conexión)";
  select.append(auto);

  const addGroup = (label, list) => {
    if (list.length === 0) return;
    const group = document.createElement("optgroup");
    group.label = label;
    for (const voice of list) {
      const option = document.createElement("option");
      option.value = voice.id;
      option.textContent = voice.engine === "gemini" ? voice.name : `${voice.name} — ${voice.lang}`;
      group.append(option);
    }
    select.append(group);
  };

  // Primero las voces neuronales (más humanas) y luego las de Windows.
  addGroup(
    "Voces neuronales (más humanas)",
    voices.filter((voice) => voice.engine === "gemini"),
  );
  addGroup(
    "Voces de Windows",
    voices
      .filter((voice) => voice.engine !== "gemini")
      .sort((a, b) => {
        const aEs = a.lang.toLowerCase().startsWith("es") ? 0 : 1;
        const bEs = b.lang.toLowerCase().startsWith("es") ? 0 : 1;
        if (aEs !== bEs) return aEs - bEs;
        return a.name.localeCompare(b.name);
      }),
  );

  select.value = voices.some((voice) => voice.id === previous) ? previous : "";
}

/** Descarta transcripciones que no son habla ("00:00", "<noise>", música…). */
function isNoiseText(text) {
  const raw = String(text || "").trim();
  if (!raw) return true;
  if (/^<.*>$/.test(raw)) return true;
  if (/^[[(].*[\])]$/.test(raw)) return true;
  if (!/[a-záéíóúüñ]/i.test(raw)) return true;

  const flat = raw.toLowerCase().replace(/[^a-z0-9áéíóúüñ]/g, "");
  if (flat.length < 3) return true;
  if (/^(noise|ruido|silencio|silencioambiente|musica|aplausos|inaudible|unintelligible|subtitulos)$/.test(flat)) {
    return true;
  }
  return false;
}

function cleanForSpeech(text) {
  let out = String(text)
    .replace(/```[\s\S]*?```/g, ". ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "enlace")
    // Emojis fuera: la voz no tiene que leerlos.
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "");

  // Saltos de línea y listas como pausas naturales.
  out = out.replace(/\s*\n+\s*/g, (match, offset, source) => {
    const before = source.slice(0, offset).trimEnd().slice(-1);
    const after = source.slice(offset + match.length).trimStart().slice(0, 1);
    if (!before || !after) return " ";
    if (/[.!?…:;]/.test(before)) return " ";
    if (after === ")" || after === "]") return " ";
    return ". ";
  });

  return out
    .replace(/[*_#>|~]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.!?]){2,}/g, "$1")
    .trim();
}

function speakText(text) {
  const clean = cleanForSpeech(text);
  if (!clean) return;

  // En Windows: voz neuronal de Gemini y, si falla, la voz del sistema (SAPI).
  if (desktop) {
    ttsBusy = true;
    if (liveMode) startBargeWatch();
    let request;
    try {
      request = desktop.speak({
        text: clean,
        voice: settings.voiceName,
        rate: Number(settings.voiceRate) || 0,
        apiKey: settings.apiKey,
        endpoint: settings.endpoint || "",
        provider: settings.provider || "gemini",
      });
    } catch (error) {
      request = Promise.reject(error);
    }
    // Si la voz no llega a arrancar, se limpia el estado para no dejar Live colgado.
    Promise.resolve(request)
      .then((result) => {
        if (result && result.ok === false && !result.aborted) {
          ttsBusy = false;
          stopBargeWatch();
          if (liveMode) scheduleLiveListen(600);
        }
      })
      .catch((error) => {
        logUiError("voz", error);
        ttsBusy = false;
        stopBargeWatch();
        if (liveMode) scheduleLiveListen(600);
      });
    return;
  }

  if (!canSpeak()) {
    toast("Este equipo no puede leer en voz alta.", true);
    return;
  }
  window.speechSynthesis.cancel();

  const voice = voices.find((item) => item.id === settings.voiceName)?.raw;
  const chunks = clean.match(/[^.!?…]{1,200}[.!?…]*/g) ?? [clean];

  for (const chunk of chunks) {
    const value = chunk.trim();
    if (!value) continue;
    const utterance = new SpeechSynthesisUtterance(value);
    if (settings.lang && settings.lang !== "auto") utterance.lang = settings.lang;
    if (voice) utterance.voice = voice;
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }
}

function stopSpeaking() {
  if (desktop) {
    try {
      const pending = desktop.stopSpeaking();
      if (pending && typeof pending.catch === "function") pending.catch((error) => logUiError("voz", error));
    } catch (error) {
      logUiError("voz", error);
    }
    return;
  }
  if (canSpeak()) window.speechSynthesis.cancel();
}

/* ---------------- Medidor de nivel del micrófono ---------------- */

let meterCtx = null;
let meterWatch = null;

function stopMeter() {
  if (meterWatch) clearInterval(meterWatch);
  meterWatch = null;
  if (meterCtx) {
    try {
      meterCtx.close();
    } catch {
      /* ya estaba cerrado */
    }
  }
  meterCtx = null;
  const meter = els.micMeter;
  if (meter) {
    meter.hidden = true;
    meter.style.setProperty("--level", "0");
  }
}

/** Pinta el nivel de la voz mientras se graba. */
function startMeter(stream) {
  stopMeter();
  const meter = els.micMeter;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!meter || !stream || !AudioCtx) return;

  meterCtx = new AudioCtx();
  const analyser = meterCtx.createAnalyser();
  analyser.fftSize = 512;
  meterCtx.createMediaStreamSource(stream).connect(analyser);
  const data = new Float32Array(analyser.fftSize);
  meter.hidden = false;

  meterWatch = setInterval(() => {
    analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    meter.style.setProperty("--level", Math.min(1, rms / 0.22).toFixed(2));
  }, 90);
}

/* ---------------- Interrumpir la voz (barge-in) ---------------- */

let ttsBusy = false; // Zoraq está leyendo en voz alta
let bargeStream = null;
let bargeCtx = null;
let bargeWatch = null;
let bargeToken = 0;
let bargeStarting = false;

// Anti-eco: con los altavoces sonando se pide un poco más de voz.
const BARGE_RMS = 0.06;
const BARGE_RMS_ECHO = 0.095;
const BARGE_FRAMES = 3;

function stopBargeWatch() {
  bargeToken += 1;
  bargeStarting = false;
  if (bargeWatch) clearInterval(bargeWatch);
  bargeWatch = null;
  if (bargeCtx) {
    try {
      bargeCtx.close();
    } catch {
      /* ya estaba cerrado */
    }
  }
  bargeCtx = null;
  bargeStream?.getTracks().forEach((track) => track.stop());
  bargeStream = null;
}

/** En modo en vivo, si subes la voz mientras Zoraq habla, se calla y te escucha. */
async function startBargeWatch() {
  if (bargeStream || bargeStarting || !liveMode || liveMuted || !ttsBusy || !navigator.mediaDevices?.getUserMedia) {
    return;
  }
  bargeStarting = true;
  const token = bargeToken + 1;
  bargeToken = token;
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    stream = null;
  }
  bargeStarting = false;
  if (!stream) return;

  // Si Zoraq terminó de hablar o se salió de Live mientras se abría el micro, se suelta.
  if (token !== bargeToken || !liveMode || liveMuted || !ttsBusy) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  bargeStream = stream;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    stopBargeWatch();
    return;
  }

  let analyser;
  try {
    bargeCtx = new AudioCtx();
    analyser = bargeCtx.createAnalyser();
    analyser.fftSize = 1024;
    bargeCtx.createMediaStreamSource(bargeStream).connect(analyser);
  } catch (error) {
    logUiError("voz", error);
    stopBargeWatch();
    return;
  }
  const data = new Float32Array(analyser.fftSize);
  let hits = 0;

  bargeWatch = setInterval(() => {
    if (!liveMode || !ttsBusy) return;
    analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    const limit = ttsBusy ? BARGE_RMS_ECHO : BARGE_RMS;
    hits = rms > limit ? hits + 1 : 0;
    if (hits >= BARGE_FRAMES) bargeIn();
  }, 120);
}

/** Calla la voz de Windows y vuelve a escuchar sin salir del modo en vivo. */
function bargeIn() {
  stopBargeWatch();
  ttsBusy = false;
  if (liveRetryTimer) {
    clearTimeout(liveRetryTimer);
    liveRetryTimer = null;
  }
  stopSpeaking();
  if (!liveMode) return;
  updateLiveText(liveMuted ? "Micrófono silenciado" : "Te escucho…");
  if (!liveMuted) liveListen();
}

/* Dictado en la app de escritorio: se graba y la IA lo pasa a texto. */

let recorder = null;
let recordStream = null;
let recordChunks = [];
let recordStarting = false;
let recordSession = 0;
let transcribing = false;

/* Modo en vivo: escucha, responde y vuelve a escuchar sin tocar el ratón. */

let liveMode = false;
let liveWatch = null;
let liveCtx = null;
let liveAnalyser = null;
let liveHasSpeech = false;
let liveSpeechFrames = 0;
let liveStartedAt = 0;
let liveLastSpeechAt = 0;
let discardRecording = false;
let liveTimerId = null;
let liveSeconds = 0;
let liveMuted = false;
let liveStarting = false;
let liveRetryTimer = null;

/** Programa la vuelta a la escucha sin acumular temporizadores. */
function scheduleLiveListen(delay = 300) {
  if (liveRetryTimer) clearTimeout(liveRetryTimer);
  liveRetryTimer = setTimeout(() => {
    liveRetryTimer = null;
    if (liveMode) liveListen();
  }, delay);
}

function paintLiveTimer() {
  const label = $("liveTimer");
  if (!label) return;
  const minutes = String(Math.floor(liveSeconds / 60)).padStart(2, "0");
  const seconds = String(liveSeconds % 60).padStart(2, "0");
  label.textContent = `${minutes}:${seconds}`;
}

/* Modos de la ventana: chat, live y ajustes. */
let uiMode = "chat";

function paintViews() {
  const isChat = uiMode === "chat";
  const hasMessages = !!(current && current.messages.length);
  if (els.welcome) els.welcome.hidden = !isChat || hasMessages;
  if (els.messages) els.messages.style.display = isChat && hasMessages ? "flex" : "none";
  if (els.keyWarning) els.keyWarning.hidden = !providerNeedsKey() || !!settings.apiKey;
}

/** Cambia entre el chat, Live audio y los ajustes. */
function setUiMode(next) {
  uiMode = next;
  const isChat = next === "chat";
  const isLive = next === "live";
  const isSettings = next === "settings";

  if (els.tabChat) {
    els.tabChat.classList.toggle("is-active", isChat);
    els.tabChat.setAttribute("aria-selected", String(isChat));
  }
  if (els.tabLive) {
    els.tabLive.classList.toggle("is-active", isLive);
    els.tabLive.setAttribute("aria-selected", String(isLive));
  }
  if (els.tabSettings) {
    els.tabSettings.classList.toggle("is-active", isSettings);
    els.tabSettings.setAttribute("aria-selected", String(isSettings));
  }
  if (els.liveBox) {
    els.liveBox.hidden = !isLive;
    els.liveBox.classList.toggle("is-active", isLive);
  }
  if (els.modal) els.modal.classList.toggle("is-active", isSettings);
  if (els.composer) els.composer.classList.toggle("is-hidden", isSettings);
  document.body.classList.toggle("live-on", isLive);
  if (!isChat && els.sidebar && els.sidebar.classList.contains("open")) closeSidebarOnMobile();
  paintViews();
}

/** Cambia entre el chat y el apartado de voz en vivo. */
function showLiveScreen(show) {
  if (show) setUiMode("live");
  else if (uiMode === "live") setUiMode("chat");
  clearInterval(liveTimerId);
  liveTimerId = null;
  if (show) {
    liveSeconds = 0;
    paintLiveTimer();
    liveTimerId = setInterval(() => {
      liveSeconds += 1;
      paintLiveTimer();
    }, 1000);
  }
}

function updateLiveText(text) {
  const label = $("liveText");
  if (label) label.textContent = text;
}

function setLiveTranscript(text) {
  const line = $("liveTranscript");
  if (line && text) line.textContent = text;
}

function paintLiveMute() {
  const button = $("liveMute");
  if (button) button.textContent = liveMuted ? "Activar micro" : "Silenciar";
  updateLiveText(liveMuted ? "Micrófono silenciado" : "Te escucho…");
}

function toggleLiveMute() {
  if (!liveMode) return;
  liveMuted = !liveMuted;
  if (liveMuted) {
    discardRecording = listening;
    stopVad();
    stopRecording();
  }
  paintLiveMute();
  if (!liveMuted) liveListen();
}

function stopVad() {
  if (liveWatch) clearInterval(liveWatch);
  liveWatch = null;
  if (liveCtx) {
    try {
      liveCtx.close();
    } catch {
      /* ya estaba cerrado */
    }
  }
  liveCtx = null;
  liveAnalyser = null;
}

/** Escucha el micrófono y para la grabación cuando la persona deja de hablar. */
function startVad(stream) {
  stopVad();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  liveCtx = new AudioCtx();
  const source = liveCtx.createMediaStreamSource(stream);
  liveAnalyser = liveCtx.createAnalyser();
  liveAnalyser.fftSize = 1024;
  source.connect(liveAnalyser);

  const data = new Float32Array(liveAnalyser.fftSize);
  liveHasSpeech = false;
  liveSpeechFrames = 0;
  liveStartedAt = Date.now();
  liveLastSpeechAt = Date.now();
  let quietSince = 0;

  liveWatch = setInterval(() => {
    if (!liveAnalyser || !listening) return;
    liveAnalyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    const now = Date.now();

    // Anti-eco: mientras Zoraq habla, se exige un poco más de voz.
    const speechLimit = ttsBusy ? 0.05 : 0.035;
    const quietLimit = ttsBusy ? 0.03 : 0.018;

    // Voz de verdad: varios tramos seguidos por encima del ruido de fondo.
    if (rms > speechLimit) {
      liveSpeechFrames += 1;
      liveHasSpeech = liveSpeechFrames >= 4;
      liveLastSpeechAt = now;
      quietSince = 0;
    } else if (liveHasSpeech && !quietSince && rms < quietLimit) {
      quietSince = now;
    }

    if (liveHasSpeech && quietSince && now - quietSince > 900) {
      stopRecording();
      return;
    }
    if (now - liveStartedAt > 20000) {
      stopRecording();
      return;
    }
    if (!liveHasSpeech && now - liveStartedAt > 7000) {
      stopRecording();
      return;
    }
    // Sin hablar durante un minuto, el modo en vivo se apaga solo.
    if (now - liveLastSpeechAt > 60000) {
      stopLiveMode();
      toast("Modo en vivo cerrado por silencio.");
    }
  }, 100);
}

async function startLiveMode() {
  if (liveMode) return;
  if ((settings.provider || "gemini") === "ollama") {
    toast("Ollama solo admite chat. Para el modo Live con voz, elige Gemini o ChatGPT.", true);
    openSettings();
    return;
  }
  if (!settings.apiKey) {
    toast("Añade tu clave de API para hablar con Zoraq.", true);
    openSettings();
    return;
  }
  if (streaming) stopStreaming();
  if ($("quickModal")) closeQuick();
  if (uiMode === "settings") closeSettings();

  if (liveRetryTimer) clearTimeout(liveRetryTimer);
  liveRetryTimer = null;
  liveStarting = false;
  liveMode = true;
  emitZoraq("zoraq:live-start", { model: settings.model, config: zoraqConfig() });
  liveMuted = false;
  paintLiveMute();
  setLiveTranscript("Habla con naturalidad. Zoraq te responde al instante.");
  showLiveScreen(true);
  await liveListen();
}

function stopLiveMode() {
  if (liveMode) emitZoraq("zoraq:live-end");
  liveMode = false;
  liveMuted = false;
  ttsBusy = false;
  liveStarting = false;
  if (liveRetryTimer) {
    clearTimeout(liveRetryTimer);
    liveRetryTimer = null;
  }
  stopBargeWatch();
  showLiveScreen(false);
  // Lo grabado se descarta: no se transcribe ni se envía al parar.
  discardRecording = listening && Boolean(recorder);
  stopVad();
  stopRecording();
  stopSpeaking();
  els.micBtn.classList.remove("listening");
  els.micBtn.title = "Hablar";
}

async function liveListen() {
  if (!liveMode || listening || liveStarting || transcribing) return;
  if (liveMuted) {
    updateLiveText("Micrófono silenciado");
    return;
  }
  liveStarting = true;
  try {
    await startRecording();
  } finally {
    liveStarting = false;
  }
}

async function startRecording() {
  if ((settings.provider || "gemini") === "ollama") {
    toast("Ollama no transcribe audio. Para dictar, elige Gemini o ChatGPT.", true);
    openSettings();
    return;
  }
  if (!settings.apiKey) {
    toast("Añade tu clave de API para dictar.", true);
    openSettings();
    return;
  }
  if (recordStarting || listening) return;

  recordStarting = true;
  const session = ++recordSession;
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    recordStarting = false;
    toast("No puedo usar el micrófono. Revisa el permiso de Windows.", true);
    if (liveMode) {
      updateLiveText("No puedo usar el micrófono");
      scheduleLiveListen(2500);
    }
    return;
  }
  recordStarting = false;

  // Si se canceló mientras se abría el micro, se suelta sin dejar la grabación colgada.
  if (session !== recordSession) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  recordStream = stream;

  recordChunks = [];
  try {
    recorder = new MediaRecorder(recordStream);
  } catch (error) {
    logUiError("voz", error);
    recordStream.getTracks().forEach((track) => track.stop());
    recordStream = null;
    toast("No se pudo iniciar la grabación.", true);
    return;
  }
  recorder.ondataavailable = (event) => {
    if (event.data.size) recordChunks.push(event.data);
  };
  recorder.onstop = finishRecording;
  recorder.onerror = (event) => {
    logUiError("voz", event?.error || "error al grabar");
  };
  try {
    recorder.start();
  } catch (error) {
    logUiError("voz", error);
    recorder = null;
    recordStream.getTracks().forEach((track) => track.stop());
    recordStream = null;
    toast("No se pudo iniciar la grabación.", true);
    return;
  }
  startMeter(recordStream);

  listening = true;

  els.micBtn.classList.add("listening");
  els.micBtn.title = "Escuchando… pulsa para parar";

  if (liveMode) {
    updateLiveText("Te escucho…");
    startVad(recordStream);
  }
}

function stopRecording() {
  // Invalida cualquier apertura de micrófono que esté a medias.
  recordSession += 1;
  recordStarting = false;
  if (recorder && recorder.state !== "inactive") {
    try {
      recorder.stop();
    } catch (error) {
      logUiError("voz", error);
    }
    return;
  }
  stopMeter();
  listening = false;
  els.micBtn.classList.remove("listening");
  els.micBtn.title = "Hablar";
}

async function finishRecording() {
  const chunks = recordChunks;
  const speechFrames = liveSpeechFrames;
  const discard = discardRecording;
  discardRecording = false;
  stopVad();
  stopMeter();
  recordChunks = [];
  recordStream?.getTracks().forEach((track) => track.stop());
  recordStream = null;
  recorder = null;
  listening = false;
  els.micBtn.classList.remove("listening");
  els.micBtn.title = "Hablar";

  if (discard) return;

  if (!chunks.length) {
    if (liveMode) scheduleLiveListen(300);
    return;
  }

  // En modo en vivo, si no hablaste, se vuelve a escuchar sin gastar la IA.
  if (liveMode && speechFrames < 4) {
    scheduleLiveListen(300);
    return;
  }

  if (liveMode) updateLiveText("Pensando…");
  else toast("Pasando tu voz a texto…");
  transcribing = true;
  try {
    const blob = new Blob(chunks, { type: chunks[0].type || "audio/webm" });
    const wav = await toWav(blob);
    const base64 = bytesToBase64(new Uint8Array(await wav.arrayBuffer()));
    countApiCall();
    const result = await desktop.transcribe({
      apiKey: settings.apiKey,
      model: settings.model || models[0]?.id || FALLBACK_MODELS[0],
      endpoint: settings.endpoint || "",
      provider: settings.provider || "gemini",
      data: base64,
      mimeType: "audio/wav",
      language: VOICE_LANGUAGES,
    });
    if (!result?.ok) throw new Error(result?.error || "No se pudo transcribir.");

    const text = String(result.text || "").replace(/\s+/g, " ").trim();

    // Ruido, silencio o subtítulos del televisor: no se envía nada.
    if (!text || isNoiseText(text)) {
      if (liveMode) {
        updateLiveText("No te he oído · te escucho");
        scheduleLiveListen(500);
        return;
      }
      toast("No te he entendido. Prueba otra vez.");
      return;
    }

    if (liveMode) setLiveTranscript(text);
    els.input.value = `${els.input.value.trim()} ${text}`.trim();
    autosize();
    if (settings.autoSendVoice || liveMode) await sendMessage();
  } catch (error) {
    if (liveMode) {
      updateLiveText("Error de voz · reintentando");
      scheduleLiveListen(1500);
      return;
    }
    toast(error?.message || "No se pudo transcribir el audio.", true);
  } finally {
    transcribing = false;
  }
}

/** Convierte la grabación a WAV mono de 16 kHz, que la IA entiende bien. */
async function toWav(blob) {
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
      /* ya estaba cerrado */
    }
  }
}

/** Abre el dictado por voz en el chat sin cortar una grabación en curso. */
function startChatVoice() {
  const wasLive = liveMode;
  if (wasLive) stopLiveMode();
  if ($("quickModal")) closeQuick();
  if (uiMode === "settings") closeSettings();
  if (!wasLive && (listening || recordStarting || transcribing)) return;

  // Al salir de Live, el micrófono tarda un instante en soltarse: se espera y se empieza.
  let tries = 0;
  const tryStart = () => {
    if (listening || recordStarting || transcribing) {
      if (wasLive && tries++ < 20) setTimeout(tryStart, 150);
      return;
    }
    startListening();
    els.input?.focus();
  };
  tryStart();
}

function startListening() {
  if (listening || recordStarting) {
    stopListening();
    return;
  }

  if (desktop) {
    startRecording();
    return;
  }

  if (!SpeechRecognition) {
    toast("Este navegador no permite dictar. Abre la app en Chrome o Edge.", true);
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = settings.lang;
  recognition.continuous = true;
  recognition.interimResults = true;

  const base = els.input.value.trim() ? `${els.input.value.trim()} ` : "";
  let finalText = "";

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) finalText += result[0].transcript;
      else interim += result[0].transcript;
    }
    els.input.value = `${base}${finalText}${interim}`.replace(/[ \t]+/g, " ").trimStart();
    autosize();
  };

  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      toast("Permite el micrófono en el navegador para hablar.", true);
    } else if (event.error === "no-speech") {
      toast("No te he oído. Prueba otra vez.");
    }
    stopListening(false);
  };

  recognition.onend = () => {
    if (!listening) return;
    stopListening(false);
    if (settings.autoSendVoice && els.input.value.trim()) sendMessage();
  };

  listening = true;
  els.micBtn.classList.add("listening");
  els.micBtn.title = "Escuchando… pulsa para parar";
  try {
    recognition.start();
  } catch {
    stopListening(false);
  }
}

function stopListening() {
  if (desktop) {
    stopRecording();
    return;
  }
  if (!listening) return;
  listening = false;
  els.micBtn.classList.remove("listening");
  els.micBtn.title = "Hablar";
  const active = recognition;
  recognition = null;
  try {
    active?.stop();
  } catch {
    /* ya estaba parado */
  }
}

/* ---------------- Modelos ---------------- */

function modelScore(id) {
  const match = String(id).match(/^gemini-(\d+)(?:\.(\d+))?-(.+)$/i);
  if (!match) return -1;
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  const kind = match[3].toLowerCase();
  let bonus = 0;
  if (kind.startsWith("flash-lite")) bonus = 30;
  else if (kind.startsWith("flash")) bonus = 20;
  else if (kind.includes("pro")) bonus = 10;
  if (/preview|exp/.test(kind)) bonus -= 5;
  return major * 1000 + minor * 10 + bonus;
}

function sortModels(list) {
  return [...list].sort((a, b) => modelScore(b.id) - modelScore(a.id));
}

function fallbackModelsForProvider(provider) {
  if (provider === "openai") return ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "o4-mini"];
  if (provider === "anthropic") return ["claude-sonnet-4-5", "claude-haiku-4-5", "claude-opus-4-1"];
  if (provider === "ollama") return settings.model ? [settings.model] : [];
  if (provider === "custom") return settings.model ? [settings.model] : [];
  return FALLBACK_MODELS;
}

function defaultModel(list) {
  const preferred = PROVIDER_META[settings.provider || "gemini"]?.model;
  const match = preferred ? list.find((model) => model.id === preferred) : null;
  const lite = list.find((model) => /flash-lite/i.test(model.id));
  return (match ?? lite ?? list[0])?.id ?? "";
}

function fillModelSelect() {
  for (const select of [els.modelSelect, els.modelSelect2].filter(Boolean)) {
    select.innerHTML = "";
    for (const model of models) {
      const option = document.createElement("option");
      option.value = model.id;
      option.textContent = model.id;
      select.append(option);
    }
    if (settings.model) select.value = settings.model;
  }
}

async function loadModels() {
  const provider = settings.provider || "gemini";
  if (providerNeedsKey(provider) && !settings.apiKey) return;
  let fetched = false;
  try {
    let list = [];
    if (desktop) {
      const data = await desktop.listModels(settings.apiKey || "", settings.endpoint || "", provider);
      if (!data?.ok) throw new Error(data?.error || "Error de la API");
      list = Array.isArray(data.models) ? data.models : [];
    } else {
      const response = await fetch(
        `/api/models?provider=${encodeURIComponent(provider)}&endpoint=${encodeURIComponent(settings.endpoint || "")}`,
        { headers: { "x-api-key": settings.apiKey || "" } },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || `Error ${response.status}`);
      list = Array.isArray(data?.models) ? data.models : [];
    }
    if (list.length === 0) throw new Error("La lista de modelos vino vacía.");
    models = sortModels(list);
    fetched = true;
  } catch (error) {
    models = fallbackModelsForProvider(provider).map((id) => ({ id, name: id }));
    if (!providerNeedsKey(provider) || settings.apiKey) toast(`No pude leer la lista de modelos: ${error.message}`, true);
  }

  if (!models.length) {
    if (settings.model) models = [{ id: settings.model, name: settings.model }];
    else models = FALLBACK_MODELS.map((id) => ({ id, name: id }));
  }
  if (!settings.model) {
    settings.model = defaultModel(models) || models[0]?.id || "";
    saveSettings();
  } else if (fetched && !models.some((model) => model.id === settings.model)) {
    settings.model = defaultModel(models);
    saveSettings();
  }
  fillModelSelect();
  updateModelSelectValue();
}

/* ---------------- Ajustes: interfaz ---------------- */

function openSettings() {
  if (liveMode) stopLiveMode();
  renderProviderControls();
  paintAppearanceControls();
  if ($("quickModal") && !$("quickModal").hidden) closeQuick();
  renderPromptRows();
  renderCommandRows();
  if ($("shortcutInput")) $("shortcutInput").value = settings.shortcut;
  if ($("textShortcutInput")) $("textShortcutInput").value = settings.shortcutText;
  paintClapToggle();
  paintClapSensitivity();
  paintUsage();
  if (els.startWindowsInput) els.startWindowsInput.checked = !!settings.startWithWindows;
  paintLoginItem();
  if (els.autoHideDockInput) els.autoHideDockInput.checked = !!settings.autoHideDock;
  els.apiKeyInput.value = settings.apiKey;
  if (els.endpointInput) els.endpointInput.value = settings.endpoint || "";
  if (els.toneSelect) els.toneSelect.value = settings.tone || "directo";
  els.systemPromptInput.value = settings.systemPrompt;
  paintPromptPreset();
  els.tempInput.value = String(Number(settings.temperature) || 0);
  els.tempValue.textContent = Number(settings.temperature || 0).toFixed(1);
  els.langInput.value = settings.lang;
  els.voiceRateInput.value = String(Number(settings.voiceRate) || 0);
  els.autoSpeakInput.checked = settings.speakReplies;
  if (els.saveHistoryInput) els.saveHistoryInput.checked = settings.saveHistory !== false;
  els.autoSendInput.checked = settings.autoSendVoice;
  fillVoiceSelect();
  paintLangButtons();
  paintApiBadge();
  setUiMode("settings");
  emitZoraq("zoraq:panel-open", { mode: "settings" });
  els.apiKeyInput.focus({ preventScroll: true });
  const body = $("zoraq-body");
  if (body) body.scrollTop = 0;
}

function closeSettings() {
  if (uiMode === "settings") setUiMode("chat");
  try {
    els.openSettingsBtn?.focus();
  } catch {
    /* sin foco disponible */
  }
}

/* Con el menú abierto, la barra superior no arrastra la ventana. */
function updateOverlayClass() {
  const quick = $("quickModal");
  const open = els.sidebar.classList.contains("open") || (quick && !quick.hidden);
  document.body.classList.toggle("overlay-open", !!open);
}

function paintPromptPreset() {
  if (!els.promptPreset) return;
  const current = els.systemPromptInput.value.trim();
  const match = Object.entries(PROMPT_PRESETS).find(
    ([key, text]) => key !== "propio" && text.trim() === current,
  );
  els.promptPreset.value = match ? match[0] : "propio";
}

// Los botones del HTML base usan códigos cortos; se traducen a los de Zoraq.
const LANG_BUTTON_VALUES = { auto: "auto", es: "es-ES", en: "en-US", pt: "pt-BR", fr: "fr-FR", de: "de-DE" };

function langButtonValue(button) {
  return LANG_BUTTON_VALUES[button.dataset.lang] ?? button.dataset.lang ?? "es-ES";
}

function paintLangButtons() {
  for (const button of document.querySelectorAll("#zoraq-lang-grid .zoraq-lang-btn")) {
    button.classList.toggle("is-active", langButtonValue(button) === settings.lang);
  }
}

function paintApiBadge() {
  const local = !providerNeedsKey();
  const hasKey = local || Boolean(settings.apiKey);
  els.apiBadge.textContent = local ? "Local (Ollama)" : hasKey ? "Configurada" : "Sin configurar";
  els.apiBadge.classList.toggle("ok", hasKey);
}

let saveTimeout = null;
function settingsChanged() {
  els.saveHint.textContent = "Guardando…";
  els.saveHint.classList.remove("ok");
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    els.saveHint.textContent = "Guardado ✓";
    els.saveHint.classList.add("ok");
  }, 400);
}

function updateSpeakButton() {
  els.toggleSpeak.classList.toggle("active", settings.speakReplies);
  els.toggleSpeak.classList.toggle("is-active", settings.speakReplies);
  els.toggleSpeak.title = settings.speakReplies
    ? "Voz alta activada (pulsa para desactivar)"
    : "Leer las respuestas en voz alta";
  if (!settings.speakReplies) stopSpeaking();
}

/* ---------------- Utilidades de pantalla ---------------- */

let toastTimer = null;
function toast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle("error", isError);
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, isError ? 6000 : 2600);
}

function autosize() {
  els.input.style.height = "auto";
  els.input.style.height = `${Math.min(els.input.scrollHeight, 200)}px`;
}

function closeSidebarOnMobile() {
  els.sidebar.classList.remove("open");
  updateOverlayClass();
}

/* ---------------- Eventos ---------------- */

function handleSendAction() {
  if (streaming) {
    stopStreaming();
    return;
  }
  sendMessage().catch((error) => {
    logUiError("chat", error);
    toast("No se pudo enviar el mensaje.", true);
  });
}
els.sendBtn.addEventListener("click", handleSendAction);

els.input.addEventListener("input", () => {
  autosize();
  if (!liveMode) return;
  // Si escribes, el micrófono se calla para no oír la habitación.
  if (els.input.value.trim()) {
    if (liveRetryTimer) {
      clearTimeout(liveRetryTimer);
      liveRetryTimer = null;
    }
    if (listening) {
      discardRecording = true;
      stopVad();
      stopRecording();
    }
    updateLiveText("Pausado · estás escribiendo");
    return;
  }
  if (!listening) {
    if (liveRetryTimer) clearTimeout(liveRetryTimer);
    liveRetryTimer = setTimeout(() => {
      liveRetryTimer = null;
      if (liveMode && !listening && !els.input.value.trim()) liveListen();
    }, 800);
  }
});
els.input.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    if (!streaming) {
      sendMessage().catch((error) => {
        logUiError("chat", error);
        toast("No se pudo enviar el mensaje.", true);
      });
    }
  }
});

els.newChat.addEventListener("click", startNewChat);
els.search.addEventListener("input", () => {
  searchTerm = els.search.value.trim();
  renderChatList();
});

els.attachBtn.addEventListener("click", () => els.fileInput.click());
els.fileInput.addEventListener("change", async () => {
  try {
    await addFiles(Array.from(els.fileInput.files ?? []));
  } catch (error) {
    logUiError("archivos", error);
    toast("No se pudo leer el archivo.", true);
  } finally {
    els.fileInput.value = "";
  }
});

/* ---------------- Búsqueda web (opcional, por mensaje) ---------------- */

let webSearchOn = false;

function paintWebSearch() {
  const button = $("zoraq-web-btn");
  if (!button) return;
  button.classList.toggle("active", webSearchOn);
  button.setAttribute("aria-pressed", String(webSearchOn));
  button.title = webSearchOn
    ? "Búsqueda web activa para este mensaje"
    : "Buscar en la web (Google). Se apaga al enviar";
}

function resetWebSearch() {
  if (!webSearchOn) return;
  webSearchOn = false;
  paintWebSearch();
}

if ($("zoraq-web-btn")) {
  $("zoraq-web-btn").addEventListener("click", () => {
    webSearchOn = !webSearchOn;
    paintWebSearch();
    toast(webSearchOn ? "Búsqueda web activada para este mensaje." : "Búsqueda web desactivada.");
  });
}

els.micBtn.addEventListener("click", () => {
  emitZoraq("zoraq:voice-start", { config: zoraqConfig() });
  // En modo en vivo, pulsar el micrófono calla a Zoraq y vuelve a escuchar.
  if (liveMode && ttsBusy) {
    bargeIn();
    return;
  }
  startListening();
});

els.toggleSpeak.addEventListener("click", () => {
  settings.speakReplies = !settings.speakReplies;
  saveSettings();
  updateSpeakButton();
  els.autoSpeakInput.checked = settings.speakReplies;
  toast(settings.speakReplies ? "Leeré las respuestas en voz alta." : "Voz alta desactivada.");
});

els.toggleTheme.addEventListener("click", () => {
  settings.theme = settings.theme === "dark" ? "light" : "dark";
  saveSettings();
  applyAppearance();
  paintAppearanceControls();
});

els.modelSelect.addEventListener("change", () => {
  settings.model = els.modelSelect.value;
  if (els.modelSelect2) els.modelSelect2.value = settings.model;
  saveSettings();
  toast(`Modelo: ${settings.model}`);
  emitZoraq("zoraq:model-change", { model: settings.model, config: zoraqConfig() });
});

els.openSettingsBtn.addEventListener("click", openSettings);
els.keyWarningBtn.addEventListener("click", openSettings);
els.closeSettings.addEventListener("click", closeSettings);
els.doneSettings.addEventListener("click", closeSettings);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (liveMode) {
    // Si Zoraq está hablando, Escape solo le calla: el modo en vivo sigue.
    if (ttsBusy) {
      bargeIn();
      return;
    }
    stopLiveMode();
    return;
  }
  if (els.sidebar.classList.contains("open")) {
    closeSidebarOnMobile();
    return;
  }
  if ($("quickModal") && !$("quickModal").hidden) {
    closeQuick();
    return;
  }
  if (uiMode === "settings") {
    closeSettings();
    return;
  }
  stopListening();
  if (desktop) desktop.closeChat();
});

for (const button of document.querySelectorAll("#zoraq-lang-grid .zoraq-lang-btn")) {
  button.addEventListener("click", () => {
    els.langInput.value = langButtonValue(button);
    els.langInput.dispatchEvent(new Event("change"));
    paintLangButtons();
  });
}

if (els.modelSelect2) {
  els.modelSelect2.addEventListener("change", () => {
    settings.model = els.modelSelect2.value;
    els.modelSelect.value = settings.model;
    saveSettings();
    settingsChanged();
  });
}

els.testKeyBtn.addEventListener("click", async () => {
  const key = els.apiKeyInput.value.trim();
  if (!key) {
    els.saveHint.textContent = "Escribe la clave primero";
    els.apiKeyInput.focus();
    return;
  }
  els.testKeyBtn.textContent = "…";
  els.saveHint.textContent = "Probando la clave…";
  try {
    const data = desktop
      ? await desktop.listModels(key, settings.endpoint || "", settings.provider || "gemini")
      : await fetch("/api/models", { headers: { "x-api-key": key } }).then((r) => r.json());
    if (!data?.ok) throw new Error(data?.error || "Clave no válida");
    els.saveHint.textContent = "Clave válida ✓";
    els.apiBadge.textContent = "Configurada";
    els.apiBadge.classList.add("ok");
  } catch (error) {
    els.saveHint.textContent = `Error: ${error.message}`;
    els.apiBadge.textContent = "Revisar clave";
    els.apiBadge.classList.remove("ok");
  } finally {
    els.testKeyBtn.textContent = "Probar";
  }
});

els.apiKeyInput.addEventListener("input", () => paintApiBadge());

els.apiKeyInput.addEventListener("change", async () => {
  settings.apiKey = els.apiKeyInput.value.trim();
  saveSettings();
  settingsChanged();
  paintApiBadge();
  if (settings.apiKey) {
    await loadModels();
    toast("Clave guardada. Puedes hablar con el asistente.");
  }
  els.keyWarning.hidden = !providerNeedsKey() || !!settings.apiKey;
});

els.toggleKeyVisibility.addEventListener("click", () => {
  const isPassword = els.apiKeyInput.type === "password";
  els.apiKeyInput.type = isPassword ? "text" : "password";
  els.toggleKeyVisibility.textContent = isPassword ? "Ocultar" : "Mostrar";
});

els.keyHelpBtn.addEventListener("click", () => window.open(KEY_URL, "_blank", "noopener"));

els.systemPromptInput.addEventListener("input", () => {
  settings.systemPrompt = els.systemPromptInput.value;
  saveSettings();
  settingsChanged();
  paintPromptPreset();
});

if (els.promptPreset) {
  els.promptPreset.addEventListener("change", () => {
    const key = els.promptPreset.value;
    if (key === "propio") return;
    const text = PROMPT_PRESETS[key];
    if (!text) return;
    els.systemPromptInput.value = text;
    settings.systemPrompt = text;
    saveSettings();
    settingsChanged();
    els.saveHint.textContent = "Personalidad aplicada";
  });
}

els.tempInput.addEventListener("input", () => {
  const value = Number(els.tempInput.value);
  settings.temperature = value;
  els.tempValue.textContent = value.toFixed(1);
  saveSettings();
  settingsChanged();
});

els.langInput.addEventListener("change", () => {
  settings.lang = els.langInput.value;
  saveSettings();
  settingsChanged();
});

els.voiceTestBtn.addEventListener("click", () => {
  speakText("Hola, soy Zoraq. Así suena mi voz.");
});

els.voiceRateInput.addEventListener("change", () => {
  settings.voiceRate = Number(els.voiceRateInput.value) || 0;
  saveSettings();
  settingsChanged();
  speakText("Así de rápido hablo ahora.");
});

els.voiceInput.addEventListener("change", () => {
  settings.voiceName = els.voiceInput.value;
  saveSettings();
  settingsChanged();
  if (settings.voiceName) {
    const sample = "Hola, así suena mi voz.";
    speakText(sample);
  }
});

els.autoSpeakInput.addEventListener("change", () => {
  settings.speakReplies = els.autoSpeakInput.checked;
  saveSettings();
  updateSpeakButton();
  settingsChanged();
});

els.autoSendInput.addEventListener("change", () => {
  settings.autoSendVoice = els.autoSendInput.checked;
  saveSettings();
  settingsChanged();
});

/* Las palmadas se guardan aparte porque las escucha el dock, no esta ventana. */
const CLAP_KEY = "zoraq.claps";

function clapEnabled() {
  try {
    return (localStorage.getItem(CLAP_KEY) ?? "on") !== "off";
  } catch {
    return true;
  }
}

function paintClapToggle() {
  const input = $("clapInput");
  if (input) input.checked = clapEnabled();
}

if ($("clapInput")) {
  $("clapInput").addEventListener("change", () => {
    try {
      localStorage.setItem(CLAP_KEY, $("clapInput").checked ? "on" : "off");
    } catch {
      /* sin almacenamiento */
    }
    settingsChanged();
    toast($("clapInput").checked ? "Dos palmadas activadas." : "Dos palmadas desactivadas.");
  });
}

/* La sensibilidad la lee el dock: se guarda en una clave compartida. */
const CLAP_SENSE_KEY = "zoraq.clapSensitivity";
const CLAP_SENSE_LABELS = ["baja", "media", "alta"];

function paintClapSensitivity() {
  const value = CLAP_SENSE_LABELS.includes(settings.clapSensitivity) ? settings.clapSensitivity : "media";
  if (els.clapSenseInput) els.clapSenseInput.value = String(CLAP_SENSE_LABELS.indexOf(value));
  const label = $("clapSenseValue");
  if (label) label.textContent = value.charAt(0).toUpperCase() + value.slice(1);
  try {
    localStorage.setItem(CLAP_SENSE_KEY, value);
  } catch {
    /* sin almacenamiento */
  }
}

if ($("clapSenseInput")) {
  $("clapSenseInput").addEventListener("input", () => {
    const index = Math.max(0, Math.min(2, Number($("clapSenseInput").value) || 0));
    settings.clapSensitivity = CLAP_SENSE_LABELS[index];
    saveSettings();
    paintClapSensitivity();
    settingsChanged();
  });
}

/* Inicio con Windows y dock replegable. */

/** Comprueba la ruta del .exe y avisa si es temporal o si cambió de sitio. */
async function paintLoginItem() {
  if (!desktop?.getLoginItem) return;
  const result = await desktop.getLoginItem();
  if (!result?.ok) return;

  if (els.startWindowsInput) els.startWindowsInput.checked = Boolean(result.enabled);

  const hint = $("startWindowsHint");
  if (!hint) return;
  const file = String(result.path || "").split(/[\\/]/).pop();

  if (result.temp) {
    hint.textContent = `Ahora mismo Zoraq se ejecuta desde una carpeta temporal (${file}). Cópialo a una carpeta fija para poder abrirlo con Windows.`;
    hint.classList.add("error");
  } else if (result.moved) {
    hint.textContent = `Zoraq cambió de carpeta desde que activaste el inicio. Desactívalo y vuelve a activarlo aquí.`;
    hint.classList.add("error");
  } else {
    hint.textContent = result.enabled
      ? `Se abre con Windows desde ${result.path}`
      : "Zoraq debe estar en una carpeta fija, no en una temporal.";
    hint.classList.remove("error");
  }
}

if (els.startWindowsInput) {
  els.startWindowsInput.addEventListener("change", async () => {
    const enabled = els.startWindowsInput.checked;
    settings.startWithWindows = enabled;
    saveSettings();
    const result = await desktop?.setLoginItem(enabled);
    if (result && result.ok === false) {
      els.startWindowsInput.checked = !enabled;
      settings.startWithWindows = !enabled;
      saveSettings();
      const hint = $("startWindowsHint");
      if (hint && result.error) {
        hint.textContent = result.error;
        hint.classList.add("error");
      }
      if (desktop?.writeLog) desktop.writeLog("app", `inicio con Windows: ${result.error || "no se pudo"}`);
      toast(result.error || "No se pudo cambiar el inicio con Windows.", true);
      return;
    }
    settingsChanged();
    toast(enabled ? "Zoraq se abrirá con Windows." : "Zoraq ya no se abre con Windows.");
    paintLoginItem();
  });
}

if (els.autoHideDockInput) {
  els.autoHideDockInput.addEventListener("change", () => {
    settings.autoHideDock = els.autoHideDockInput.checked;
    saveSettings();
    desktop?.setDockAutoHide(settings.autoHideDock);
    settingsChanged();
    toast(
      settings.autoHideDock
        ? "El dock se repliega a los 10 segundos."
        : "El dock se queda siempre visible.",
    );
  });
}

/* Pestañas: Chat, Live audio y Ajustes. */
if (els.tabChat) {
  els.tabChat.addEventListener("click", () => {
    if (liveMode) stopLiveMode();
    else if (uiMode === "settings") closeSettings();
    else setUiMode("chat");
  });
}

if (els.tabLive) {
  els.tabLive.addEventListener("click", () => {
    if (!liveMode) startLiveMode();
    else setUiMode("live");
  });
}

if ($("openQuick")) $("openQuick").addEventListener("click", openQuick);
if ($("openSettings")) $("openSettings").addEventListener("click", openSettings);
if ($("newChat")) {
  $("newChat").addEventListener("click", () => {
    startNewChat();
    emitZoraq("zoraq:new-chat");
  });
}

/* Controles añadidos del panel de ajustes base. */
if (els.endpointInput) {
  els.endpointInput.addEventListener("change", () => {
    settings.endpoint = els.endpointInput.value.trim();
    saveSettings();
    settingsChanged();
  });
}

if (els.toneSelect) {
  els.toneSelect.addEventListener("change", () => {
    settings.tone = els.toneSelect.value;
    saveSettings();
    settingsChanged();
    emitZoraq("zoraq:config-updated", { config: zoraqConfig() });
  });
}

if (els.saveHistoryInput) {
  els.saveHistoryInput.addEventListener("change", () => {
    settings.saveHistory = els.saveHistoryInput.checked;
    saveSettings();
    settingsChanged();
  });
}

if (els.saveSettingsBtn) {
  els.saveSettingsBtn.addEventListener("click", () => {
    settings.apiKey = els.apiKeyInput.value.trim();
    if (els.endpointInput) settings.endpoint = els.endpointInput.value.trim();
    if (els.toneSelect) settings.tone = els.toneSelect.value;
    settings.temperature = Number(els.tempInput.value);
    settings.speakReplies = els.autoSpeakInput.checked;
    if (els.saveHistoryInput) settings.saveHistory = els.saveHistoryInput.checked;
    saveSettings();
    syncActiveProviderFromSettings();
    flushProviderStore();
    renderProviderControls();
    paintApiBadge();
    updateSpeakButton();
    settingsChanged();
    toast("Cambios guardados.");
    emitZoraq("zoraq:config-updated", { config: zoraqConfig() });
  });
}

/* Proveedores de IA (añadido): selector, campos y guardado cifrado. */
if (els.providerSelect) {
  els.providerSelect.addEventListener("change", () => {
    switchProvider(els.providerSelect.value).catch((error) => logUiError("proveedores", error));
  });
}

if (els.providerKeyToggle) {
  els.providerKeyToggle.addEventListener("click", () => {
    if (!els.providerKey) return;
    const isPassword = els.providerKey.type === "password";
    els.providerKey.type = isPassword ? "text" : "password";
    els.providerKeyToggle.textContent = isPassword ? "Ocultar" : "Mostrar";
  });
}

if (els.providerTemp) {
  els.providerTemp.addEventListener("input", () => {
    if (els.providerTempVal) els.providerTempVal.textContent = Number(els.providerTemp.value).toFixed(1);
  });
}

if (els.providerTestBtn) {
  els.providerTestBtn.addEventListener("click", async () => {
    const provider = els.providerSelect?.value || settings.provider || "gemini";
    const key = els.providerKey?.value.trim() || "";
    const endpoint = els.providerEndpoint?.value.trim() || "";
    const hint = els.providerHint;
    if (!key && providerNeedsKey(provider)) {
      if (hint) hint.textContent = "Escribe la API Key del proveedor antes de probar.";
      els.providerKey?.focus();
      return;
    }
    if (!desktop?.listModels) {
      if (hint) hint.textContent = "Solo se puede probar desde la app de escritorio.";
      return;
    }
    const label = els.providerTestBtn.textContent;
    els.providerTestBtn.disabled = true;
    els.providerTestBtn.textContent = "…";
    if (hint) hint.textContent = "Probando la conexión…";
    try {
      const data = await desktop.listModels(key, endpoint, provider);
      if (!data?.ok) throw new Error(data?.error || "Clave no válida");
      const count = Array.isArray(data.models) ? data.models.length : 0;
      if (hint) hint.textContent = `Conexión correcta ✓${count ? ` (${count} modelos disponibles)` : ""}`;
    } catch (error) {
      if (hint) hint.textContent = `Error: ${error?.message || error}`;
    } finally {
      els.providerTestBtn.disabled = false;
      els.providerTestBtn.textContent = label || "Probar";
    }
  });
}

if (els.providerSaveBtn) {
  els.providerSaveBtn.addEventListener("click", () => {
    saveProviderFromCard().catch((error) => logUiError("proveedores", error));
  });
}

if (els.resetSettingsBtn) {
  els.resetSettingsBtn.addEventListener("click", () => {
    settings.lang = defaultSettings.lang;
    settings.apiKey = "";
    settings.endpoint = "";
    settings.tone = defaultSettings.tone;
    settings.temperature = defaultSettings.temperature;
    settings.speakReplies = defaultSettings.speakReplies;
    settings.saveHistory = defaultSettings.saveHistory;
    saveSettings();
    paintLangButtons();
    paintApiBadge();
    openSettings();
    toast("Ajustes de la tarjeta restablecidos.");
    emitZoraq("zoraq:config-updated", { config: zoraqConfig() });
  });
}

if ($("liveMute")) {
  $("liveMute").addEventListener("click", toggleLiveMute);
  // «Parar de hablar» calla a Zoraq y vuelve a escuchar sin salir de Live.
  els.liveStopVoice?.addEventListener("click", bargeIn);
  $("liveEnd").addEventListener("click", () => stopLiveMode());
  $("liveClose").addEventListener("click", () => stopLiveMode());
  // Tocar el orbe también calla a Zoraq mientras habla.
  document.querySelector(".live-stage")?.addEventListener("click", () => {
    if (ttsBusy) bargeIn();
  });
}

els.clearAllBtn.addEventListener("click", async () => {
  if (!confirm("Se borrarán todas las conversaciones de este equipo. ¿Continuar?")) return;
  try {
    await dbClear();
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudieron borrar las conversaciones.", true);
    return;
  }
  stopStreaming();
  current = null;
  chats = [];
  renderChatList();
  renderMessages();
  setChatTitle("Nuevo chat");
  updateWelcome();
  toast("Conversaciones borradas.");
});

els.refreshModelsBtn.addEventListener("click", async () => {
  await loadModels();
  toast(`Modelos disponibles: ${models.length}`);
});

els.openSidebar.addEventListener("click", () => {
  els.sidebar.classList.add("open");
  updateOverlayClass();
});
els.closeSidebar.addEventListener("click", closeSidebarOnMobile);

/* Las tarjetas del inicio salen de los ajustes: el usuario puede cambiarlas. */
function renderChips() {
  const box = $("zoraq-chips");
  if (!box) return;
  box.innerHTML = "";
  for (const item of settings.quickPrompts) {
    const chip = document.createElement("button");
    chip.className = "zoraq-chip";
    chip.type = "button";
    chip.textContent = item.label;
    chip.dataset.prompt = item.prompt;
    chip.addEventListener("click", () => {
      const prompt = chip.dataset.prompt ?? "";
      els.input.value = prompt;
      autosize();
      if (!prompt.endsWith(": ")) sendMessage();
      else els.input.focus();
    });
    box.append(chip);
  }
}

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

/* Regenerar la última respuesta con Ctrl+R dentro del chat */
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "r" && document.activeElement === els.input) {
    event.preventDefault();
    regenerate();
  }
});

/* ---------------- App de escritorio ---------------- */

// Si la orden llega mientras la ventana arranca, se guarda y se aplica al final.
let booted = false;
const earlyActions = [];

function handleDesktopAction(action) {
  if (!action) return;

  if (!booted && typeof action === "object") {
    earlyActions.push(action);
    return;
  }

  if (typeof action === "string") {
    if (action === "voice") {
      // El botón Voz del dock también interrumpe la lectura.
      if (liveMode && ttsBusy) bargeIn();
      else startListening();
    } else if (action === "new") startNewChat();
    else if (action === "quick") openQuick();
    else if (action === "live") startLiveMode();
    return;
  }

  if (action.type === "quick") openQuick();
  else if (action.type === "live") startLiveMode();
  else if (action.type === "voice") startChatVoice();
  else if (action.type === "settings") openSettings();
  else if (action.type === "tool") runClipboardTool(action.tool, action.text);
  else if (action.type === "attach") addCaptureFile(action.file);
  else if (action.type === "text") loadSelectedText(action.text);
  else if (action.type === "files") addIncomingFiles(action.files);
}

if (desktop) {
  document.body.classList.add("desktop");
  els.collapseBtn?.addEventListener("click", () => desktop.closeChat());
  // La ✕ de la cabecera solo cierra el chat; la app sigue en el dock.
  els.quitBtn?.addEventListener("click", () => desktop.closeChat());
  els.quitAppBtn?.addEventListener("click", () => desktop.quit());

  // El widget puede pedir "hablar", "chat nuevo" o las acciones rápidas.
  desktop.onCommand?.((action) => {
    try {
      handleDesktopAction(action);
    } catch (error) {
      logUiError("app", error);
    }
  });

  // El fin de la voz avisa al modo en vivo para volver a escuchar.
  desktop.onTtsDone?.(() => {
    ttsBusy = false;
    stopBargeWatch();
    if (liveMode && !streaming) scheduleLiveListen(120);
  });
}

/* ---------------- API pública del panel (compatibilidad con el HTML base) ---------------- */

const TONE_RULES = {
  directo: "\n\nEstilo: directo y útil.",
  tecnico: "\n\nEstilo: técnico y preciso.",
  creativo: "\n\nEstilo: creativo y cercano.",
  conciso: "\n\nEstilo: muy breve; ve al grano.",
};

function toneRule(value) {
  return TONE_RULES[value] || "";
}

function emitZoraq(name, detail = {}) {
  try {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  } catch {
    /* sin eventos disponibles */
  }
}

function zoraqConfig() {
  return {
    lang: settings.lang === "es-ES" ? "es" : settings.lang,
    apiKey: settings.apiKey,
    endpoint: settings.endpoint || "",
    provider: settings.provider || "gemini",
    model: settings.model,
    tone: settings.tone || "directo",
    temperature: settings.temperature,
    autoTts: Boolean(settings.speakReplies),
    saveHistory: settings.saveHistory !== false,
  };
}

window.Zoraq = {
  open: (mode = "chat") => {
    if (mode === "live") startLiveMode();
    else if (mode === "settings") openSettings();
    else {
      if (liveMode) stopLiveMode();
      setUiMode("chat");
      setTimeout(() => els.input.focus(), 40);
    }
    emitZoraq("zoraq:panel-open", { mode });
  },
  close: () => {
    if (liveMode) stopLiveMode();
    else if (uiMode === "settings") closeSettings();
    else if (uiMode === "live") setUiMode("chat");
    else if (desktop?.closeChat) desktop.closeChat();
    emitZoraq("zoraq:panel-close");
  },
  setStatus: (text, isLive = false) => {
    try {
      localStorage.setItem("zoraq.status", String(text ?? ""));
      localStorage.setItem("zoraq.ledLive", isLive ? "1" : "0");
    } catch {
      /* sin almacenamiento */
    }
    emitZoraq("zoraq:status", { text, isLive });
  },
  setLiveText: (txt) => {
    const caption = $("zoraq-live-caption");
    if (caption) caption.textContent = String(txt ?? "");
  },
  setApiTestResult: (ok, msg) => {
    if (els.saveHint) els.saveHint.textContent = ok ? `✓ ${msg || "API conectada"}` : `✕ ${msg || "Error de API"}`;
    if (els.apiBadge) {
      els.apiBadge.textContent = ok ? "Configurada" : "Revisar clave";
      els.apiBadge.classList.toggle("ok", Boolean(ok));
    }
  },
  getConfig: () => zoraqConfig(),
  reply: (text) => {
    if (!current) current = emptyChat();
    const message = { id: uid(), role: "assistant", text: String(text ?? ""), ts: Date.now() };
    current.messages.push(message);
    renderMessages();
    persistCurrent().catch((error) => logUiError("historial", error));
    speakText(message.text);
    emitZoraq("zoraq:reply", { text: message.text });
  },
  note: (text) => {
    if (!els.messages) return;
    const div = document.createElement("div");
    div.className = "zoraq-msg system-note";
    div.textContent = String(text ?? "");
    els.messages.append(div);
    if (uiMode === "chat") {
      els.messages.style.display = "flex";
      if (els.welcome) els.welcome.hidden = true;
    }
    scrollToBottom(true);
  },
};

/* ---------------- Mensajes de error amables ---------------- */

function friendlyError(message) {
  const text = String(message || "");
  // La clave inválida se comprueba antes que la ausente: «API key not valid» también dice «api key».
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

/** Explica por qué la IA terminó sin texto, en lugar de dejar la respuesta vacía. */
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

/* ---------------- Guardar respuestas ---------------- */

function downloadFile(name, content, type = "text/markdown") {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function saveMessageAsFile(message) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const name = `zoraq-${stamp}.md`;
  const text = String(message.text || "");
  if (desktop?.saveFile) {
    const result = await desktop.saveFile({
      name,
      content: text,
      filters: [
        { name: "Markdown", extensions: ["md"] },
        { name: "Texto", extensions: ["txt"] },
      ],
    });
    if (result?.ok) toast(`Guardado en ${result.path}`);
    else if (!result?.cancelled) toast(result?.error || "No se pudo guardar.", true);
    return;
  }
  downloadFile(name, text);
}

/* ---------------- Captura de pantalla ---------------- */

function addCaptureFile(file) {
  if (!file?.data) return;
  pendingFiles.push({
    kind: "image",
    mimeType: file.mimeType || "image/png",
    name: file.name || `captura-${Date.now()}.png`,
    data: file.data,
    preview: `data:${file.mimeType || "image/png"};base64,${file.data}`,
  });
  renderAttachments();
}

/** Texto que llega del atajo global: se carga en la caja del chat. */
function loadSelectedText(text) {
  const value = String(text || "").trim();
  if (!value) {
    toast("No hay texto seleccionado. Selecciona algo y prueba otra vez.", true);
    return;
  }
  const currentText = els.input.value.trim();
  els.input.value = currentText ? `${currentText} ${value}` : value;
  autosize();
  els.input.focus();
  els.input.setSelectionRange(els.input.value.length, els.input.value.length);
  updateWelcome();
  toast(`Texto cargado (${value.length} caracteres).`);
}

/** Archivos que se sueltan sobre el dock: se adjuntan al mensaje. */
async function addIncomingFiles(list) {
  let added = 0;
  for (const file of Array.isArray(list) ? list : []) {
    if (!file?.data) continue;
    const name = String(file.name || "archivo");
    const mimeType = String(file.mimeType || "");
    try {
      if (mimeType.startsWith("image/")) {
        pendingFiles.push({
          kind: "image",
          mimeType,
          name,
          data: file.data,
          preview: `data:${mimeType};base64,${file.data}`,
        });
        added += 1;
      } else if (mimeType === "application/pdf" || /\.pdf$/i.test(name)) {
        pendingFiles.push({ kind: "pdf", mimeType: "application/pdf", name, data: file.data, preview: null });
        added += 1;
      } else if (desktop?.extractFile) {
        const result = await desktop.extractFile({ name, data: file.data });
        if (!result?.ok) {
          toast(`${name}: ${result?.error || "no se pudo leer."}`, true);
          continue;
        }
        const body = `Contenido de ${name}:\n\n${result.text}${result.truncated ? "\n\n[contenido recortado]" : ""}`;
        pendingFiles.push({
          kind: "text",
          mimeType: "text/plain",
          name,
          data: bytesToBase64(new TextEncoder().encode(body)),
          preview: null,
        });
        added += 1;
      } else {
        toast(`${name}: este tipo de archivo necesita la app de escritorio.`, true);
      }
    } catch (error) {
      toast(error?.message || `No se pudo leer ${name}.`, true);
    }
  }

  renderAttachments();
  if (added) toast(added === 1 ? "1 archivo listo para enviar." : `${added} archivos listos para enviar.`);
}

async function captureScreen(mode) {
  if (!desktop?.captureScreen) {
    toast("La captura solo funciona en la app de escritorio.", true);
    return;
  }
  toast(mode === "region" ? "Arrastra sobre la zona que quieres recortar." : "Capturando la pantalla…");
  let result = null;
  try {
    result = await desktop.captureScreen(mode);
  } catch (error) {
    logUiError("captura", error);
    toast("No se pudo capturar la pantalla.", true);
    return;
  }
  if (!result?.ok) {
    if (!result?.cancelled) toast(result?.error || "No se pudo capturar.", true);
    return;
  }
  addCaptureFile(result);
  toast("Captura añadida al mensaje.");
  els.input.focus();
}

/* ---------------- Acciones rápidas (panel ✨) ---------------- */

const QUICK_PROMPTS = {
  summarize: (text) => `Resume este texto en 3 puntos clave y dime la conclusión principal:\n\n${text}`,
  translate: (text) =>
    `Traduce este texto. Si ya está en español, tradúcelo al inglés; si está en otro idioma, tradúcelo al español:\n\n${text}`,
  explain: (text) => `Explícame este texto de forma sencilla, como si tuviera 12 años, con un ejemplo:\n\n${text}`,
};

let quickNotes = [];
let quickAppsLoaded = false;

let quickReturnFocus = null;

function openQuick() {
  const modal = $("quickModal");
  if (!modal) return;
  if (!quickReturnFocus) quickReturnFocus = document.activeElement;
  modal.hidden = false;
  updateOverlayClass();
  readClipboard();
  loadNotes().catch((error) => logUiError("notas", error));
  if (!quickAppsLoaded) loadApps().catch((error) => logUiError("sistema", error));
  renderQuickCommands();
  renderRoutines();
  $("quickOutput").hidden = true;
  $("closeQuick")?.focus();
}

function closeQuick() {
  const modal = $("quickModal");
  if (modal) modal.hidden = true;
  updateOverlayClass();
  const back = quickReturnFocus;
  quickReturnFocus = null;
  if (back && typeof back.focus === "function" && document.contains(back)) {
    try {
      back.focus();
    } catch {
      /* sin foco disponible */
    }
  }
}

async function readClipboard() {
  const area = $("clipText");
  const badge = $("clipBadge");
  if (!area || !badge) return;
  if (!desktop?.readClipboard) {
    badge.textContent = "Solo escritorio";
    return;
  }
  try {
    const result = await desktop.readClipboard();
    const text = String(result?.text || "");
    area.value = text;
    badge.textContent = text ? `${text.length} caracteres` : "Vacío";
    badge.classList.toggle("ok", Boolean(text));
  } catch (error) {
    logUiError("portapapeles", error);
    badge.textContent = "Error";
    badge.classList.remove("ok");
  }
}

async function runClipboardTool(tool, givenText) {
  const builder = QUICK_PROMPTS[tool];
  if (!builder) return;

  let text = String(givenText ?? "").trim();
  if (!text) text = String($("clipText")?.value || "").trim();
  if (!text && desktop?.readClipboard) {
    try {
      const result = await desktop.readClipboard();
      text = String(result?.text || "").trim();
    } catch (error) {
      logUiError("portapapeles", error);
    }
  }
  if (!text) {
    toast("El portapapeles está vacío. Copia un texto primero.", true);
    return;
  }

  const cut = text.length > 12000 ? `${text.slice(0, 12000)}\n\n[texto recortado]` : text;
  closeQuick();
  els.input.value = builder(cut);
  autosize();
  await sendMessage();
}

function renderNotes() {
  const box = $("quickNotes");
  if (!box) return;
  box.innerHTML = "";

  const visible = quickNotes.filter((note) => !note.done).slice(0, 20);
  $("notesBadge").textContent = String(visible.length);

  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "zq-help";
    empty.textContent = "No hay notas guardadas.";
    box.append(empty);
    return;
  }

  for (const note of visible) {
    const row = document.createElement("div");
    row.className = "zq-note";

    const text = document.createElement("span");
    text.className = "zq-note-text";
    text.textContent = note.text;

    const meta = document.createElement("span");
    meta.className = "zq-note-meta";
    if (note.type === "reminder" && note.due) {
      meta.textContent = `⏰ ${new Date(note.due).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}`;
    } else {
      meta.textContent = "Nota";
    }

    const done = document.createElement("button");
    done.type = "button";
    done.className = "zq-mini";
    done.textContent = "Hecho";
    done.addEventListener("click", async () => {
      await desktop?.updateNote(note.id, { done: true });
      await loadNotes();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "zq-mini";
    del.textContent = "✕";
    del.title = "Borrar";
    del.addEventListener("click", async () => {
      await desktop?.deleteNote(note.id);
      await loadNotes();
    });

    const info = document.createElement("div");
    info.className = "zq-note-info";
    info.append(text, meta);

    row.append(info, done, del);
    box.append(row);
  }
}

async function loadNotes() {
  if (!desktop?.listNotes) {
    renderNotes();
    return;
  }
  const result = await desktop.listNotes();
  quickNotes = Array.isArray(result?.notes) ? result.notes : [];
  renderNotes();
}

async function addQuickNote() {
  const input = $("noteInput");
  const due = $("noteDue");
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  const dueTime = due.value ? new Date(due.value).getTime() : null;
  const result = await desktop?.addNote({
    text,
    type: dueTime ? "reminder" : "note",
    due: dueTime,
  });
  if (!result?.ok) {
    toast(result?.error || "No se pudo guardar la nota.", true);
    return;
  }
  input.value = "";
  due.value = "";
  toast(dueTime ? "Recordatorio guardado." : "Nota guardada.");
  await loadNotes();
}

async function loadApps() {
  const box = $("quickApps");
  if (!box || !desktop?.listApps) return;
  const result = await desktop.listApps();
  const apps = Array.isArray(result?.apps) ? result.apps : [];
  if (!apps.length) return;
  quickAppsLoaded = true;
  box.innerHTML = "";
  for (const appInfo of apps) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zq-mini";
    button.textContent = appInfo.label;
    button.addEventListener("click", async () => {
      const opened = await desktop.openApp(appInfo.id);
      if (!opened?.ok) toast(opened?.error || "No se pudo abrir.", true);
    });
    box.append(button);
  }
}

function renderQuickCommands() {
  const box = $("quickCommands");
  if (!box) return;
  box.innerHTML = "";
  if (!settings.commands.length) {
    const help = document.createElement("span");
    help.className = "zq-help";
    help.textContent = "Añade comandos en Ajustes para tenerlos a un clic.";
    box.append(help);
    return;
  }
  for (const item of settings.commands) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zq-mini";
    button.textContent = item.label;
    button.title = item.command;
    button.addEventListener("click", () => runCommand(item.label, item.command));
    box.append(button);
  }
}

async function runCommand(label, command) {
  if (!desktop?.runCommand) {
    toast("Solo funciona en la app de escritorio.", true);
    return;
  }
  const output = $("quickOutput");
  output.hidden = false;
  output.textContent = "Esperando confirmación…";
  let result = null;
  try {
    result = await desktop.runCommand({ label, command });
  } catch (error) {
    logUiError("sistema", error);
    output.hidden = true;
    toast("No se pudo ejecutar el comando.", true);
    return;
  }
  if (result?.cancelled) {
    output.hidden = true;
    return;
  }
  output.hidden = false;
  output.textContent = result?.ok
    ? result.output || "Comando terminado sin salida."
    : `⚠︎ ${result?.error || "El comando falló."}${result?.output ? `\n${result.output}` : ""}`;
  if (!result?.ok) desktop.writeLog?.("sistema", `${command}: ${result?.error || "falló"}`);
}

/* ---------------- Rutinas (varias acciones seguidas) ---------------- */

const ROUTINE_MAX = 4;

function renderRoutines() {
  const box = $("routineList");
  if (!box) return;
  box.innerHTML = "";

  const routines = Array.isArray(settings.routines) ? settings.routines : [];
  const badge = $("routineBadge");
  if (badge) badge.textContent = `${routines.length}/${ROUTINE_MAX}`;

  if (!routines.length) {
    const help = document.createElement("span");
    help.className = "zq-help";
    help.textContent = "Aún no hay rutinas. Crea una abajo.";
    box.append(help);
    return;
  }

  for (const routine of routines) {
    const run = document.createElement("button");
    run.type = "button";
    run.className = "zq-mini";
    run.textContent = routine.label;
    run.title = (routine.steps ?? []).join(" → ");
    run.addEventListener("click", () => runRoutine(routine));

    const del = document.createElement("button");
    del.type = "button";
    del.className = "zq-mini";
    del.textContent = "✕";
    del.title = `Borrar «${routine.label}»`;
    del.addEventListener("click", () => {
      settings.routines = routines.filter((item) => item.id !== routine.id);
      saveSettings();
      renderRoutines();
    });

    box.append(run, del);
  }
}

/** Ejecuta una acción de la rutina. Devuelve true si salió bien. */
async function runRoutineStep(step) {
  const raw = String(step || "").trim();
  const value = flatText(raw);
  if (!value) return true;

  if (/^(volumen|sonido|audio) (arriba|\+)$/.test(value) || /^(sube|aumenta)( el)? (volumen|sonido|audio)$/.test(value)) {
    return Boolean((await desktop?.setVolume("up"))?.ok);
  }
  if (/^(volumen|sonido|audio) (abajo|-)$/.test(value) || /^(baja|reduce)( el)? (volumen|sonido|audio)$/.test(value)) {
    return Boolean((await desktop?.setVolume("down"))?.ok);
  }
  if (/^(silencia|silenciar|mute)$/.test(value)) {
    return Boolean((await desktop?.setVolume("mute"))?.ok);
  }
  if (/^(bloquea|bloquear)( la sesion| el equipo| el pc)?$/.test(value)) {
    const result = await desktop?.lockSession();
    return Boolean(result?.ok) || Boolean(result?.cancelled);
  }
  if (/^(captura|captura de pantalla|pantallazo|haz una captura)$/.test(value)) {
    const result = await desktop?.captureScreen("full");
    if (result?.ok) addCaptureFile(result);
    return Boolean(result?.ok);
  }
  if (/^(cierra|cerrar) (el )?chat$/.test(value)) {
    closeQuick();
    desktop?.closeChat();
    return true;
  }
  if (/^(abre|abrir|lanza|lanzar|inicia) /.test(value)) {
    const name = raw.replace(/^(abre|abrir|lanza|lanzar|inicia)\s+/i, "");
    const result = await desktop?.openAppByName(name);
    return Boolean(result?.ok);
  }
  if (/^comando /.test(value)) {
    const command = raw.replace(/^comando\s+/i, "");
    const result = await desktop?.runCommand({ label: command, command });
    return Boolean(result?.ok);
  }
  return false;
}

async function runRoutine(routine) {
  if (!desktop) {
    toast("Las rutinas solo funcionan en la app de escritorio.", true);
    return;
  }
  const steps = Array.isArray(routine.steps) ? routine.steps : [];
  const output = $("quickOutput");
  if (output) {
    output.hidden = false;
    output.textContent = `Ejecutando «${routine.label}»…`;
  }

  let done = 0;
  for (const step of steps) {
    let ok = false;
    try {
      ok = await runRoutineStep(step);
    } catch (error) {
      desktop.writeLog?.("rutina", `${routine.label}: ${error?.message || error}`);
    }
    if (ok) done += 1;
    else desktop.writeLog?.("rutina", `${routine.label}: no se pudo «${step}»`);
  }

  const text = `Rutina «${routine.label}»: ${done}/${steps.length} acciones.`;
  if (output) output.textContent = text;
  toast(text, done < steps.length);
}

/* ---------------- Ajustes: atajo, tarjetas, comandos y datos ---------------- */

async function applyShortcut() {
  const hint = $("shortcutHint");
  if (!desktop?.setShortcut) return;
  const result = await desktop.setShortcut(settings.shortcut);
  if (!hint) return;
  if (result?.ok) {
    hint.textContent = result.accelerator ? `Activo: ${result.accelerator}` : "Atajo desactivado.";
    hint.classList.remove("error");
  } else {
    hint.textContent = result?.error || "No se pudo activar el atajo.";
    hint.classList.add("error");
  }
}

function renderPromptRows() {
  const box = $("promptList");
  if (!box) return;
  box.innerHTML = "";

  settings.quickPrompts.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "zq-row";

    const label = document.createElement("input");
    label.className = "zq-row-label";
    label.value = item.label;
    label.placeholder = "Nombre";
    label.addEventListener("input", () => {
      settings.quickPrompts[index].label = label.value;
      saveSettings();
      renderChips();
    });

    const prompt = document.createElement("input");
    prompt.className = "zq-row-value";
    prompt.value = item.prompt;
    prompt.placeholder = "Texto que se escribe al pulsar";
    prompt.addEventListener("input", () => {
      settings.quickPrompts[index].prompt = prompt.value;
      saveSettings();
      renderChips();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "zq-mini";
    del.textContent = "✕";
    del.title = "Quitar tarjeta";
    del.addEventListener("click", () => {
      settings.quickPrompts.splice(index, 1);
      saveSettings();
      renderPromptRows();
      renderChips();
    });

    const fields = document.createElement("div");
    fields.className = "zq-row-fields";
    fields.append(label, prompt);
    row.append(fields, del);
    box.append(row);
  });
}

function renderCommandRows() {
  const box = $("commandList");
  if (!box) return;
  box.innerHTML = "";

  settings.commands.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "zq-row";

    const label = document.createElement("input");
    label.className = "zq-row-label";
    label.value = item.label;
    label.placeholder = "Nombre";
    label.addEventListener("input", () => {
      settings.commands[index].label = label.value;
      saveSettings();
    });

    const command = document.createElement("input");
    command.className = "zq-row-value";
    command.value = item.command;
    command.placeholder = "Comando de Windows";
    command.spellcheck = false;
    command.addEventListener("input", () => {
      settings.commands[index].command = command.value;
      saveSettings();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "zq-mini";
    del.textContent = "✕";
    del.title = "Quitar comando";
    del.addEventListener("click", () => {
      settings.commands.splice(index, 1);
      saveSettings();
      renderCommandRows();
    });

    const fields = document.createElement("div");
    fields.className = "zq-row-fields";
    fields.append(label, command);
    row.append(fields, del);
    box.append(row);
  });

  if (!settings.commands.length) {
    const help = document.createElement("p");
    help.className = "zq-help";
    help.textContent = "Todavía no hay comandos guardados.";
    box.append(help);
  }
}

async function exportHistory() {
  let all = [];
  try {
    all = await dbAll();
  } catch (error) {
    logUiError("historial", error);
    toast("No se pudo leer el historial.", true);
    return;
  }
  const payload = { app: "Zoraq", version: 1, exportedAt: new Date().toISOString(), chats: all };
  const content = JSON.stringify(payload, null, 2);
  const name = `zoraq-historial-${new Date().toISOString().slice(0, 10)}.json`;

  if (desktop?.saveFile) {
    const result = await desktop.saveFile({
      name,
      content,
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (result?.ok) toast(`Historial exportado (${all.length} chats).`);
    else if (!result?.cancelled) toast(result?.error || "No se pudo exportar.", true);
    return;
  }
  downloadFile(name, content, "application/json");
  toast(`Historial exportado (${all.length} chats).`);
}

async function importHistoryFile(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const list = Array.isArray(parsed) ? parsed : parsed?.chats;
    if (!Array.isArray(list)) throw new Error("El archivo no tiene una lista de chats.");
    const valid = list.filter((chat) => chat && chat.id && Array.isArray(chat.messages));
    if (!valid.length) throw new Error("No hay conversaciones válidas en el archivo.");
    if (!confirm(`Se añadirán ${valid.length} conversaciones. ¿Continuar?`)) return;
    for (const chat of valid) await dbPut(chat);
    await refreshChatList();
    toast(`Importadas ${valid.length} conversaciones.`);
  } catch (error) {
    toast(`No se pudo importar: ${error.message}`, true);
  }
}

/* Botones del panel de acciones rápidas */

if ($("closeQuick")) {
  $("closeQuick").addEventListener("click", closeQuick);
  $("quickDone").addEventListener("click", closeQuick);
  $("quickModal").addEventListener("click", (event) => {
    if (event.target === $("quickModal")) closeQuick();
  });

  $("clipRead").addEventListener("click", readClipboard);
  $("clipCopy").addEventListener("click", async () => {
    const text = $("clipText").value;
    const result = await desktop?.writeClipboard(text);
    if (result?.ok) toast("Texto copiado al portapapeles.");
    else toast("No se pudo copiar.", true);
    readClipboard();
  });
  $("clipClear").addEventListener("click", async () => {
    await desktop?.clearClipboard();
    $("clipText").value = "";
    readClipboard();
    toast("Portapapeles limpiado.");
  });
  for (const button of document.querySelectorAll("[data-clip-action]")) {
    button.addEventListener("click", () => runClipboardTool(button.dataset.clipAction));
  }

  $("volDown").addEventListener("click", () => desktop?.setVolume("down"));
  $("volUp").addEventListener("click", () => desktop?.setVolume("up"));
  $("volMute").addEventListener("click", () => desktop?.setVolume("mute"));
  $("lockBtn").addEventListener("click", async () => {
    const result = await desktop?.lockSession();
    if (result && result.ok === false && !result.cancelled) toast(result.error || "No se pudo bloquear.", true);
  });
  $("runBtn").addEventListener("click", () => {
    const command = $("runInput").value.trim();
    if (!command) return;
    runCommand(command, command);
  });
  $("runInput").addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      const command = $("runInput").value.trim();
      if (command) runCommand(command, command);
    }
  });

  $("noteAddBtn").addEventListener("click", addQuickNote);
  $("noteInput").addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      addQuickNote();
    }
  });

  $("captureRegionBtn").addEventListener("click", () => {
    closeQuick();
    captureScreen("region");
  });
  $("captureFullBtn").addEventListener("click", () => {
    closeQuick();
    captureScreen("full");
  });
}

if ($("zoraq-capture-btn")) {
  $("zoraq-capture-btn").addEventListener("click", () => captureScreen("region"));
}

if ($("promptAdd")) {
  $("promptAdd").addEventListener("click", () => {
    settings.quickPrompts.push({ label: "Nueva tarjeta", prompt: "" });
    saveSettings();
    renderPromptRows();
    renderChips();
  });
}

if ($("commandAdd")) {
  $("commandAdd").addEventListener("click", () => {
    settings.commands.push({ label: "Nuevo comando", command: "" });
    saveSettings();
    renderCommandRows();
    renderQuickCommands();
  });
}

if ($("shortcutInput")) {
  $("shortcutInput").addEventListener("change", async () => {
    settings.shortcut = $("shortcutInput").value.trim();
    saveSettings();
    settingsChanged();
    await applyShortcut();
  });
}

if ($("textShortcutInput")) {
  $("textShortcutInput").addEventListener("change", async () => {
    settings.shortcutText = $("textShortcutInput").value.trim();
    saveSettings();
    settingsChanged();
    const hint = $("textShortcutHint");
    const result = await desktop?.setTextShortcut(settings.shortcutText);
    if (!hint || !result) return;
    hint.textContent = result.ok
      ? result.accelerator
        ? `Activo: ${result.accelerator}`
        : "Atajo desactivado."
      : result.error || "No se pudo activar el atajo.";
    hint.classList.toggle("error", result.ok === false);
  });
}

if ($("routineAdd")) {
  $("routineAdd").addEventListener("click", () => {
    const nameInput = $("routineName");
    const stepsInput = $("routineSteps");
    const label = String(nameInput?.value || "").trim();
    const steps = String(stepsInput?.value || "")
      .split(/\n|;/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!label) {
      toast("Ponle un nombre a la rutina.", true);
      nameInput?.focus();
      return;
    }
    if (!steps.length) {
      toast("Añade al menos una acción, una por línea.", true);
      stepsInput?.focus();
      return;
    }

    settings.routines = Array.isArray(settings.routines) ? settings.routines : [];
    if (settings.routines.length >= ROUTINE_MAX) {
      toast(`Máximo ${ROUTINE_MAX} rutinas. Borra una primero.`, true);
      return;
    }

    settings.routines.push({ id: uid(), label: label.slice(0, 32), steps: steps.slice(0, 8) });
    saveSettings();
    renderRoutines();
    if (nameInput) nameInput.value = "";
    if (stepsInput) stepsInput.value = "";
    toast(`Rutina «${label}» guardada.`);
  });
}

if ($("exportBtn")) {
  $("exportBtn").addEventListener("click", exportHistory);
  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", async () => {
    await importHistoryFile($("importFile").files?.[0]);
    $("importFile").value = "";
  });
  $("openLogsBtn").addEventListener("click", async () => {
    const result = await desktop?.openLogs();
    if (result && result.ok === false) toast(result.error || "No se pudo abrir.", true);
  });
}

/* ---------------- Arranque ---------------- */

async function init() {
  let savedAppearance = null;
  if (desktop?.appearanceGet) {
    try {
      savedAppearance = await desktop.appearanceGet();
    } catch {
      savedAppearance = null;
    }
  }
  if (
    savedAppearance &&
    typeof savedAppearance.iconDataUrl === "string" &&
    savedAppearance.iconDataUrl.startsWith("data:image/") &&
    !settings.appIcon
  ) {
    settings.appIcon = savedAppearance.iconDataUrl;
    saveSettings();
  }
  applyAppearance();
  initAppearanceControls();
  applyAppIcon();
  if (desktop?.appearanceSave) {
    const payload = { vars: computeAppearanceVars(), theme: settings.theme };
    if (settings.appIcon) payload.iconDataUrl = settings.appIcon;
    try {
      Promise.resolve(desktop.appearanceSave(payload)).catch(() => {});
    } catch {
      /* sin escritorio */
    }
  }
  await initProviders();
  updateSpeakButton();
  renderChips();
  initUpdater();
  renderPromptRows();
  renderCommandRows();
  if ($("shortcutInput")) $("shortcutInput").value = settings.shortcut;
  paintClapToggle();
  paintClapSensitivity();
  paintUsage();
  renderRoutines();
  applyShortcut();

  if (desktop) {
    desktop.setTextShortcut?.(settings.shortcutText);
    desktop.setDockAutoHide?.(settings.autoHideDock);
    paintLoginItem();
    paintWebSearch();
    loadVoices();
  } else if (canSpeak()) {
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    setTimeout(loadVoices, 400);
  }

  await refreshChatList();

  if (!providerNeedsKey() || settings.apiKey) {
    await loadModels();
  } else {
    models = fallbackModelsForProvider(settings.provider || "gemini").map((id) => ({ id, name: id }));
    if (!models.length && settings.model) models = [{ id: settings.model, name: settings.model }];
    settings.model = settings.model || models[0]?.id || PROVIDER_META[settings.provider || "gemini"]?.model || FALLBACK_MODELS[0];
    fillModelSelect();
    updateModelSelectValue();
  }

  current = emptyChat();
  renderMessages();
  updateWelcome();
  setUiMode("chat");

  if (chats.length > 0) {
    await openChat(chats[0].id);
  }
  if (!desktop) els.input.focus();

  // Órdenes que llegaron del dock mientras la ventana cargaba.
  booted = true;
  for (const action of earlyActions.splice(0)) {
    try {
      handleDesktopAction(action);
    } catch (error) {
      logUiError("app", error);
    }
  }
}

init().catch((error) => {
  logUiError("app", error);
  toast("Algo falló al arrancar. Reinicia Zoraq; si sigue, revisa los ajustes.", true);
});
