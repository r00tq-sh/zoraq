const { contextBridge, ipcRenderer } = require("electron");

let counter = 0;
const streams = new Map();

function safeCall(callback, ...args) {
  if (typeof callback !== "function") return;
  try {
    callback(...args);
  } catch (error) {
    console.error("[zoraq] error en callback del chat:", error);
  }
}

ipcRenderer.on("chat:chunk", (_event, message) => {
  if (!message?.id) return;
  safeCall(streams.get(message.id)?.onChunk, message.text, message.finishReason);
});

ipcRenderer.on("chat:error", (_event, message) => {
  if (!message?.id) return;
  const handlers = streams.get(message.id);
  if (!handlers) return;
  streams.delete(message.id);
  safeCall(handlers.onError, message.message);
});

ipcRenderer.on("chat:end", (_event, message) => {
  if (!message?.id) return;
  const handlers = streams.get(message.id);
  if (!handlers) return;
  streams.delete(message.id);
  safeCall(handlers.onEnd, message.aborted === true);
});

contextBridge.exposeInMainWorld("asistenteDesktop", {
  isDesktop: true,
  platform: process.platform,

  openChat: (action) => ipcRenderer.send("window:open-chat", action),
  closeChat: () => ipcRenderer.send("window:close-chat"),
  bringToFront: () => ipcRenderer.send("window:front"),
  toggleChat: () => ipcRenderer.send("window:toggle-chat"),
  quit: () => ipcRenderer.send("window:quit"),
  onCommand: (callback) => {
    ipcRenderer.on("chat:command", (_event, action) => callback?.(action));
  },
  openExternal: (url) => ipcRenderer.send("app:open-external", url),

  listModels: (apiKey, endpoint, provider) => ipcRenderer.invoke("chat:models", apiKey, endpoint, provider),

  startChat: async (payload, handlers) => {
    const id = `s${++counter}`;
    streams.set(id, handlers ?? {});
    let result = null;
    try {
      result = await ipcRenderer.invoke("chat:start", { id, payload });
    } catch (error) {
      streams.delete(id);
      throw new Error(error?.message || "No se pudo iniciar el chat.");
    }
    if (!result?.ok) {
      streams.delete(id);
      throw new Error(result?.error || "No se pudo iniciar el chat.");
    }
    return {
      abort: () => ipcRenderer.send("chat:abort", id),
    };
  },

  transcribe: (options) => ipcRenderer.invoke("audio:transcribe", options),

  searchFiles: (query, options) => ipcRenderer.invoke("files:search", query, options),
  openPath: (target) => ipcRenderer.invoke("files:open", target),
  revealPath: (target) => ipcRenderer.invoke("files:reveal", target),
  fileRoots: () => ipcRenderer.invoke("files:roots"),

  listVoices: () => ipcRenderer.invoke("tts:voices"),
  speak: (options) => ipcRenderer.invoke("tts:speak", options),
  stopSpeaking: () => ipcRenderer.invoke("tts:stop"),
  onTtsDone: (callback) => {
    ipcRenderer.on("tts:done", () => callback?.());
  },
  isSpeaking: () => ipcRenderer.invoke("tts:speaking"),
  onTtsState: (callback) => {
    ipcRenderer.on("tts:state", (_event, speaking) => callback?.(Boolean(speaking)));
  },

  // Portapapeles
  readClipboard: () => ipcRenderer.invoke("clipboard:read"),
  writeClipboard: (text) => ipcRenderer.invoke("clipboard:write", text),
  clearClipboard: () => ipcRenderer.invoke("clipboard:clear"),

  // Control del sistema
  listApps: () => ipcRenderer.invoke("system:apps"),
  setVolume: (action) => ipcRenderer.invoke("system:volume", action),
  lockSession: () => ipcRenderer.invoke("system:lock"),
  openApp: (id) => ipcRenderer.invoke("system:open-app", id),
  openAppByName: (name) => ipcRenderer.invoke("system:open-app-name", name),
  findApp: (name) => ipcRenderer.invoke("system:find-app", name),
  runCommand: (options) => ipcRenderer.invoke("system:run", options),

  // Notas y recordatorios
  listNotes: () => ipcRenderer.invoke("notes:list"),
  addNote: (note) => ipcRenderer.invoke("notes:add", note),
  updateNote: (id, patch) => ipcRenderer.invoke("notes:update", { id, patch }),
  deleteNote: (id) => ipcRenderer.invoke("notes:delete", id),

  // Captura de pantalla y archivos
  captureScreen: (mode) => ipcRenderer.invoke("screen:capture", { mode }),
  extractFile: (options) => ipcRenderer.invoke("files:extract", options),
  saveFile: (options) => ipcRenderer.invoke("files:save", options),

  // Asistente del equipo: captura para la IA, ratón y teclado, e internet
  assistantScreenshot: () => ipcRenderer.invoke("assistant:screenshot"),
  assistantAct: (options) => ipcRenderer.invoke("assistant:act", options),
  webSearch: (query) => ipcRenderer.invoke("web:search", query),
  webPage: (url) => ipcRenderer.invoke("web:page", url),

  // Google Workspace: OAuth local con tokens cifrados y herramientas
  assistantGoogle: (options) => ipcRenderer.invoke("assistant:google", options),
  googleStatus: (options) => ipcRenderer.invoke("google:status", options),
  googleConfigure: (data) => ipcRenderer.invoke("google:configure", data),
  googleImportCredentials: (data) => ipcRenderer.invoke("google:import-credentials", data),
  googleConnect: (options) => ipcRenderer.invoke("google:connect", options),
  googleDisconnect: () => ipcRenderer.invoke("google:disconnect"),

  // Registros y atajos
  writeLog: (scope, message) => ipcRenderer.invoke("log:write", { scope, message }),
  openLogs: () => ipcRenderer.invoke("logs:open"),
  setShortcut: (accelerator) => ipcRenderer.invoke("shortcut:set", accelerator),
  setTextShortcut: (accelerator) => ipcRenderer.invoke("shortcut:text:set", accelerator),
  // Copia la selección de la ventana activa (el atajo global hace lo mismo).
  readSelectedText: () => ipcRenderer.invoke("text:capture"),

  // Inicio con Windows y dock
  getLoginItem: () => ipcRenderer.invoke("app:login-item:get"),
  setLoginItem: (enabled) => ipcRenderer.invoke("app:login-item:set", enabled),
  setDockAutoHide: (enabled) => ipcRenderer.send("dock:autohide", enabled),

  // Ventana de recorte de pantalla
  captureSelected: (rect) => ipcRenderer.send("capture:selected", rect),
  captureCancel: () => ipcRenderer.send("capture:cancel"),

  // Proveedores de IA (claves cifradas en local con safeStorage)
  providersCatalog: () => ipcRenderer.invoke("providers:catalog"),
  providersLoad: () => ipcRenderer.invoke("providers:load"),
  providersSave: (data) => ipcRenderer.invoke("providers:save", data),

  // Actualizaciones
  appVersion: () => ipcRenderer.invoke("app:version"),
  updaterCheck: (options) => ipcRenderer.invoke("updater:check", options),
  updaterDownload: (options) => ipcRenderer.invoke("updater:download", options),
  updaterInstall: (filePath) => ipcRenderer.invoke("updater:install", filePath),

  // Asistente inicial: marca el onboarding como completado en el proceso principal
  onboardingComplete: (data) => ipcRenderer.invoke("onboarding:complete", data),

  // Apariencia: tema de colores e icono de la aplicación
  appearanceGet: () => ipcRenderer.invoke("appearance:get"),
  appearanceSave: (data) => ipcRenderer.invoke("appearance:save", data),
  onAppearance: (callback) => {
    ipcRenderer.on("appearance:changed", (_event, data) => callback?.(data));
  },
});
