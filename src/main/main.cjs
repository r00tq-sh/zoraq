/**
 * App de escritorio. Ventana sin marco, siempre arriba y centrada en la parte
 * superior de la pantalla. También usa la voz del sistema de Windows.
 */

const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  shell,
  session,
  clipboard,
  globalShortcut,
  desktopCapturer,
  dialog,
  Notification,
  nativeImage,
} = require("electron");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const zlib = require("node:zlib");
const { spawn, execFile } = require("node:child_process");
const providers = require("./providers/index.cjs");
const secureStore = require("./secure-store.cjs");
const updater = require("./updater.cjs");
const assistant = require("./assistant.cjs");
const google = require("./google.cjs");

const RENDERER_DIR = path.join(__dirname, "..", "renderer");
// La ventana mide 24 px más que el contenido (660 px) y el CSS deja 16 px arriba
// y ~20 px abajo: así ningún borde ni sombra interior toca el límite de la ventana.
const WIDGET = { width: 704, height: 84 };
const CHAT = { width: 704, height: 524 };

let widget = null; // barra pequeña, siempre arriba
let chat = null; // ventana del chat (solo existe cuando está abierta)
let pendingAction = null; // orden que espera a que el chat termine de cargar
let speech = null; // proceso de voz en curso (Windows o reproductor WAV)
let speechJob = null; // síntesis o reproducción de voz en curso
let speechSeq = 0;
let chatClosing = false; // el chat se está desvaneciendo antes de cerrarse
let chatFade = null; // temporizador de la animación de opacidad
let captureOverlay = null; // ventana transparente para recortar una zona
let chatLoaded = false; // la ventana del chat ya terminó de cargar
let dockHoverTimer = null; // vigilancia del borde superior para mostrar el dock
let shortcutValue = ""; // atajo global activo
let textShortcutValue = ""; // atajo global que trae el texto seleccionado
let dockAutoHide = false; // el dock se repliega cuando no se usa
let dockHideTimer = null; // cuenta atrás para replegar el dock
const streams = new Map(); // id -> AbortController
const gemini = () => require("./providers/gemini.cjs"); // carga diferida (voces Gemini)

/** Envía un evento a una ventana solo si sigue viva. Nunca lanza error. */
function safeSend(sender, channel, payload) {
  try {
    if (!sender || sender.isDestroyed?.()) return false;
    sender.send(channel, payload);
    return true;
  } catch {
    return false;
  }
}

/* ---------------- Apariencia (tema e icono personalizado) ---------------- */

const APPEARANCE_FILE = () => path.join(app.getPath("userData"), "appearance.json");
let appearance = { iconDataUrl: null, vars: null, theme: "dark" };
let appearanceIcon = null;

// Solo se guardan colores. Las sombras, radios o filtros que dejaron versiones
// antiguas en appearance.json podían pintar un halo alrededor de la ventana
// transparente, así que se descartan al cargar y al guardar.
const APPEARANCE_VAR_KEYS = new Set([
  "--accent",
  "--accent-hover",
  "--accent-soft",
  "--accent-glow",
  "--bg",
  "--bg-solid",
  "--bg-surface",
  "--bg-hover",
  "--border",
  "--border-strong",
  "--text",
  "--text-muted",
  "--assistant-bubble",
  "--assistant-text",
  "--user-bubble",
  "--user-text",
  "--accent-rgb",
]);

function cleanAppearanceVars(raw) {
  const vars = {};
  if (!raw || typeof raw !== "object") return vars;
  for (const [name, value] of Object.entries(raw)) {
    if (!APPEARANCE_VAR_KEYS.has(name) || typeof value !== "string" || value.length >= 300) continue;
    vars[name] = value;
  }
  return vars;
}

function loadAppearance() {
  try {
    const raw = JSON.parse(fs.readFileSync(APPEARANCE_FILE(), "utf8"));
    if (!raw || typeof raw !== "object") return;
    appearance.theme = raw.theme === "light" ? "light" : "dark";
    if (raw.vars && typeof raw.vars === "object") {
      appearance.vars = cleanAppearanceVars(raw.vars);
    }
    if (typeof raw.iconDataUrl === "string" && raw.iconDataUrl.startsWith("data:image/") && raw.iconDataUrl.length < 2000000) {
      const img = nativeImage.createFromDataURL(raw.iconDataUrl);
      if (!img.isEmpty()) {
        appearance.iconDataUrl = raw.iconDataUrl;
        appearanceIcon = img;
      }
    }
  } catch {
    /* primera ejecución: sin apariencia guardada */
  }
}

function saveAppearance() {
  try {
    fs.mkdirSync(path.dirname(APPEARANCE_FILE()), { recursive: true });
    fs.writeFileSync(APPEARANCE_FILE(), JSON.stringify({ ...appearance, iconDataUrl: appearance.iconDataUrl || null }), "utf8");
  } catch (error) {
    logLine("app", `apariencia: ${error?.message || error}`);
  }
}

function windowIconOption() {
  return appearanceIcon || path.join(RENDERER_DIR, "logo.png");
}

function applyIconToWindow(win) {
  if (!win || win.isDestroyed()) return;
  try {
    win.setIcon(windowIconOption());
  } catch {
    /* sistema sin icono de ventana */
  }
}

function applyIconToAllWindows() {
  for (const win of [widget, chat, captureOverlay]) applyIconToWindow(win);
}

function broadcastAppearance() {
  const payload = { iconDataUrl: appearance.iconDataUrl, vars: appearance.vars, theme: appearance.theme };
  for (const win of BrowserWindow.getAllWindows()) safeSend(win.webContents, "appearance:changed", payload);
}

/* ---------------- Ventanas ---------------- */

const FADE_MS = 170; // el chat entra y sale con la misma duración

/** Cambia la opacidad de una ventana de forma suave (entrada y salida iguales). */
function fadeWindow(win, from, to, done) {
  if (chatFade) clearInterval(chatFade);
  const start = Date.now();
  try {
    win.setOpacity(from);
  } catch {
    /* la plataforma no admite opacidad */
  }

  chatFade = setInterval(() => {
    if (win.isDestroyed()) {
      clearInterval(chatFade);
      chatFade = null;
      return;
    }
    const t = Math.min(1, (Date.now() - start) / FADE_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    try {
      win.setOpacity(from + (to - from) * eased);
    } catch {
      /* ignora */
    }
    if (t >= 1) {
      clearInterval(chatFade);
      chatFade = null;
      done?.();
    }
  }, 16);
}

function fit({ width, height }) {
  const area = screen.getPrimaryDisplay().workArea;
  return {
    width: Math.min(width, area.width - 24),
    height: Math.min(height, area.height - 24),
  };
}

function placeWidget() {
  if (!widget) return;
  const area = screen.getPrimaryDisplay().workArea;
  const { width, height } = widget.getBounds();
  widget.setBounds({
    x: Math.round(area.x + (area.width - width) / 2),
    y: area.y + 8,
    width,
    height,
  });
}

function createWidget() {
  widget = new BrowserWindow({
    ...fit(WIDGET),
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    roundedCorners: false,
    // Windows: sin WS_THICKFRAME no hay borde, sombra ni marco nativo que se
    // recorte alrededor de la ventana transparente (hasShadow no basta allí).
    thickFrame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: false,
    alwaysOnTop: true,
    show: false,
    title: "Zoraq",
    icon: windowIconOption(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  widget.setAlwaysOnTop(true, "screen-saver");
  widget.setMenuBarVisibility(false);
  widget.webContents.on("did-fail-load", (_event, code, description) => {
    logLine("app", `el dock no cargó (${code} ${description})`);
  });
  widget.webContents.on("render-process-gone", (_event, details) => {
    logLine("app", `el dock se cerró por error (${details?.reason || "desconocido"})`);
  });
  widget.loadFile(path.join(RENDERER_DIR, "widget.html")).catch((error) => {
    logLine("app", `no se pudo abrir el dock: ${error?.message || error}`);
  });

  widget.once("ready-to-show", () => {
    placeWidget();
    widget.show();
  });

  widget.on("closed", () => {
    widget = null;
    if (chat) chat.close();
    app.quit();
  });

  widget.on("unresponsive", () => logLine("app", "el dock no responde"));
}

function openChat(action) {
  cancelDockHide();
  if (chat && chat.isDestroyed()) chat = null;
  if (widget && !widget.isVisible()) showDock();
  if (chat) {
    if (chatClosing) {
      chatClosing = false;
      fadeWindow(chat, chat.getOpacity(), 1);
    }
    if (chat.isMinimized()) chat.restore();
    chat.show();
    chat.focus();
    if (action) {
      if (chatLoaded) safeSend(chat.webContents, "chat:command", action);
      else pendingAction = action;
    }
    return;
  }

  chatLoaded = false;
  pendingAction = action || null;

  const area = screen.getPrimaryDisplay().workArea;
  const size = fit(CHAT);

  chat = new BrowserWindow({
    ...size,
    x: Math.round(area.x + (area.width - size.width) / 2),
    y: area.y + 92,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    roundedCorners: false,
    // Windows: sin WS_THICKFRAME no hay borde ni sombra nativa en la ventana.
    thickFrame: false,
    resizable: true,
    minWidth: 560,
    minHeight: 420,
    maximizable: true,
    fullscreenable: false,
    skipTaskbar: false,
    alwaysOnTop: false,
    show: false,
    opacity: 0,
    title: "Zoraq",
    icon: windowIconOption(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });

  chat.setMenuBarVisibility(false);
  chat.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url).catch(() => {});
    return { action: "deny" };
  });

  // Si el widget pidió voz o chat nuevo, se lo decimos en cuanto carga.
  chat.webContents.on("did-finish-load", () => {
    chatLoaded = true;
    if (!chat || !pendingAction) return;
    safeSend(chat.webContents, "chat:command", pendingAction);
    pendingAction = null;
  });
  chat.webContents.on("did-fail-load", (_event, code, description) => {
    logLine("app", `el chat no cargó (${code} ${description})`);
  });
  chat.webContents.on("render-process-gone", (_event, details) => {
    logLine("app", `el chat se cerró por error (${details?.reason || "desconocido"})`);
  });

  chat.loadFile(path.join(RENDERER_DIR, "index.html")).catch((error) => {
    logLine("app", `no se pudo abrir el chat: ${error?.message || error}`);
  });

  chat.once("ready-to-show", () => {
    if (!chat || chat.isDestroyed()) return;
    chat.show();
    chat.focus();
    fadeWindow(chat, 0, 1);
  });

  // Al cerrar el chat se liberan sus recursos: solo queda el widget.
  chat.on("closed", () => {
    stopSpeech();
    for (const controller of streams.values()) controller.abort();
    streams.clear();
    if (captureOverlay && !captureOverlay.isDestroyed()) captureOverlay.close();
    if (chatFade) clearInterval(chatFade);
    chatFade = null;
    chatClosing = false;
    chatLoaded = false;
    pendingAction = null;
    chat = null;
    scheduleDockHide();
  });
}

/** Cierra el chat con la misma animación con la que se abre. */
function closeChatSmooth() {
  if (!chat || chatClosing) return;
  chatClosing = true;
  const win = chat;
  fadeWindow(win, win.getOpacity(), 0, () => {
    if (!win.isDestroyed()) win.close();
  });
}

/* ---------------- Asistente inicial ---------------- */

const ONBOARDING_FILE = () => path.join(app.getPath("userData"), "onboarding.json");

function onboardingCompleted() {
  try {
    const data = JSON.parse(fs.readFileSync(ONBOARDING_FILE(), "utf8"));
    return data?.completed === true;
  } catch {
    return false;
  }
}

/* ---------------- Auto-ocultar el dock ---------------- */

const DOCK_HIDE_MS = 10000;

function cancelDockHide() {
  if (dockHideTimer) clearTimeout(dockHideTimer);
  dockHideTimer = null;
}

/** Replega el dock tras 10 s sin chat abierto, si el ajuste está activo. */
function scheduleDockHide() {
  cancelDockHide();
  if (!dockAutoHide || chat || !widget) return;
  dockHideTimer = setTimeout(() => {
    dockHideTimer = null;
    if (!dockAutoHide || chat || !widget) return;
    try {
      widget.hide();
    } catch {
      /* ya estaba oculto */
    }
  }, DOCK_HIDE_MS);
}

function showDock() {
  if (!widget) return;
  placeWidget();
  widget.showInactive();
  scheduleDockHide();
}

/** Con el dock replegado, acercar el cursor arriba lo muestra otra vez. */
function watchDockHover() {
  // Solo vigila el cursor cuando el auto-ocultar está activo: así no gasta nada de fondo.
  if (dockHoverTimer || !dockAutoHide) return;
  dockHoverTimer = setInterval(() => {
    if (!dockAutoHide || !widget || widget.isDestroyed?.()) return;
    if (widget.isVisible()) return;
    const area = screen.getPrimaryDisplay().workArea;
    if (screen.getCursorScreenPoint().y <= area.y + 8) showDock();
  }, 250);
}

function stopDockHover() {
  if (dockHoverTimer) clearInterval(dockHoverTimer);
  dockHoverTimer = null;
}

/* ---------------- Permisos (micrófono) ---------------- */

function allowPermissions() {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === "media" || permission === "audioCapture" || permission === "clipboard-read");
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === "media");
}

/* ---------------- Chat ---------------- */

ipcMain.handle("chat:start", async (event, params = {}) => {
  const { id, payload } = params ?? {};
  const sender = event.sender;
  if (!id || !payload || typeof payload !== "object") {
    return { ok: false, error: "Petición de chat no válida." };
  }

  // Si se repite el mismo identificador, se cancela la petición anterior.
  const previous = streams.get(id);
  if (previous) previous.abort();
  const controller = new AbortController();
  streams.set(id, controller);

  const sendError = (message) => safeSend(sender, "chat:error", { id, message });
  const sendEnd = (aborted = false) => safeSend(sender, "chat:end", { id, aborted });

  (async () => {
    try {
      await providers.chatStream(
        {
          provider: payload?.provider,
          apiKey: payload?.apiKey,
          model: payload?.model,
          system: payload?.system,
          temperature: payload?.temperature,
          endpoint: payload?.endpoint,
          messages: payload?.messages,
          webSearch: payload?.webSearch === true,
          signal: controller.signal,
        },
        {
          onText: (text) => {
            if (text) safeSend(sender, "chat:chunk", { id, text });
          },
          onFinish: (reason) => {
            if (reason && reason !== "STOP") {
              safeSend(sender, "chat:chunk", { id, text: "", finishReason: reason });
            }
          },
        },
      );
      if (controller.signal.aborted) sendEnd(true);
      else sendEnd(false);
    } catch (error) {
      if (controller.signal.aborted || error?.name === "AbortError") {
        sendEnd(true);
      } else {
        const message = error?.message || "No se pudo obtener respuesta.";
        logLine(payload?.provider || "proveedor", message);
        sendError(message);
      }
    } finally {
      streams.delete(id);
    }
  })();

  return { ok: true };
});

ipcMain.on("chat:abort", (_event, id) => {
  const controller = streams.get(id);
  if (controller) controller.abort();
});

ipcMain.handle("chat:models", async (_event, apiKey, endpoint, provider) => {
  try {
    const models = await providers.listModels(provider, apiKey, endpoint);
    return { ok: true, models };
  } catch (error) {
    const message = error?.message || "No se pudo leer la lista de modelos.";
    logLine(provider || "proveedor", `modelos: ${message}`);
    return { ok: false, error: message };
  }
});

ipcMain.handle("audio:transcribe", async (_event, params = {}) => {
  const { apiKey, model, data, mimeType, language, endpoint, provider } = params ?? {};
  try {
    const text = await providers.transcribeAudio({ provider, apiKey, model, data, mimeType, language, endpoint });
    return { ok: true, text };
  } catch (error) {
    const message = error?.message || "No se pudo transcribir el audio.";
    logLine("transcripción", message);
    return { ok: false, error: message };
  }
});

/* ---------------- Voz: Gemini (neuronal) con respaldo de Windows (SAPI) ---------------- */

/** Archivos temporales de voz dentro de los datos de la app (no en la carpeta compartida). */
function voiceTempFile(name) {
  const dir = path.join(app.getPath("userData"), "tmp");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, name);
}

function ensureScript(name, lines) {
  const file = voiceTempFile(name);
  try {
    if (fs.existsSync(file) && fs.statSync(file).size > 0) return file;
  } catch {
    /* se vuelve a escribir */
  }
  fs.writeFileSync(file, lines.join("\r\n"), "utf8");
  return file;
}

/** Borra restos de voz de más de un día para no llenar el disco. */
function pruneVoiceTemp() {
  try {
    const dir = path.join(app.getPath("userData"), "tmp");
    const now = Date.now();
    for (const name of fs.readdirSync(dir)) {
      if (!/^voz-.*\.(txt|wav)$/.test(name)) continue;
      const full = path.join(dir, name);
      try {
        if (now - fs.statSync(full).mtimeMs > 86400000) fs.unlinkSync(full);
      } catch {
        /* en uso o ya borrado */
      }
    }
  } catch {
    /* todavía no hay carpeta temporal */
  }
}

function scriptPath() {
  return ensureScript("voz.ps1", [
    "param([string]$TextFile, [string]$Voice = '', [int]$Rate = 0)",
    "Add-Type -AssemblyName System.Speech",
    "$text = Get-Content -Raw -LiteralPath $TextFile -Encoding UTF8",
    "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    "$synth.Rate = $Rate",
    "if ($Voice -ne '') { try { $synth.SelectVoice($Voice) } catch { } }",
    "$synth.Speak($text)",
    "$synth.Dispose()",
  ]);
}

function runPowerShell(args) {
  return spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...args], {
    windowsHide: true,
  });
}

/** Reproductor de WAV: suena hasta el final y se calla al matar el proceso. */
function wavPlayerPath() {
  return ensureScript("voz-wav.ps1", [
    "param([string]$AudioFile)",
    "Add-Type -AssemblyName System",
    "$player = New-Object System.Media.SoundPlayer",
    "$player.SoundLocation = $AudioFile",
    "$player.PlaySync()",
    "$player.Dispose()",
  ]);
}

// El ritmo se pide como estilo de la voz neuronal.
function speechStyle(rate) {
  const value = Number(rate) || 0;
  let pace = "speak at a natural, relaxed conversational pace";
  if (value <= -3) pace = "speak very slowly and calmly, leaving clear pauses";
  else if (value < 0) pace = "speak a little slower and calmly";
  else if (value >= 3) pace = "speak quickly and with energy";
  else if (value > 0) pace = "speak a little faster, keeping it natural";
  return `warm, natural and conversational, like a real person talking; ${pace}`;
}

ipcMain.handle("tts:voices", async () => {
  const neural = gemini().TTS_VOICES.map((voice) => ({
    id: `gemini:${voice.name}`,
    name: voice.label,
    lang: "Neuronal · multilingüe",
    engine: "gemini",
  }));
  if (process.platform !== "win32") return { ok: true, voices: neural };

  const command = [
    "Add-Type -AssemblyName System.Speech",
    "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    "$s.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo } | ForEach-Object { \"$($_.Name)|$($_.Culture.Name)\" }",
    "$s.Dispose()",
  ].join("; ");

  return new Promise((resolve) => {
    let settled = false;
    let out = "";
    let timer = null;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      const sapi = ok
        ? out
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const [name, culture] = line.split("|");
              return { id: name, name, lang: culture || "", engine: "sapi" };
            })
            .filter((voice) => voice.id)
        : [];
      resolve({ ok, voices: [...neural, ...sapi] });
    };

    let child;
    try {
      child = runPowerShell(["-Command", command]);
    } catch (error) {
      logLine("voz", `lista de voces: ${error?.message || error}`);
      resolve({ ok: false, voices: neural });
      return;
    }
    timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        /* ya terminado */
      }
      finish(false);
    }, 8000);
    child.stdout?.on("data", (chunk) => {
      if (out.length < 32000) out += chunk.toString("utf8");
    });
    child.on("close", () => finish(true));
    child.on("error", () => finish(false));
  });
});

function stopSpeech(silent = false) {
  if (speechJob) {
    const job = speechJob;
    speechJob = null;
    job.silent = silent;
    try {
      job.controller.abort();
    } catch {
      /* ya terminada */
    }
  }
  if (speech) {
    const proc = speech;
    if (proc.__zoraqJob) proc.__zoraqJob.silent = silent;
    speech = null;
    try {
      proc.kill();
    } catch {
      /* ya terminó */
    }
  }
  broadcastSpeechState();
}

/** Cierra un trabajo de voz: borra el archivo temporal y avisa al chat una sola vez. */
/** Avisa a las ventanas de si Zoraq está hablando (el dock no necesita sondear). */
function broadcastSpeechState() {
  const speaking = Boolean(speech || speechJob);
  for (const win of BrowserWindow.getAllWindows()) safeSend(win.webContents, "tts:state", speaking);
}

function finishSpeechJob(job) {
  if (job.finished) return;
  job.finished = true;
  if (job.file) {
    const file = job.file;
    job.file = null;
    try {
      fs.unlink(file, () => {});
    } catch {
      /* ya borrado */
    }
  }
  if (speechJob === job) speechJob = null;
  broadcastSpeechState();
  if (job.done || job.silent) return;
  job.done = true;
  // Avisa al chat: el modo en vivo vuelve a escuchar al terminar de hablar.
  safeSend(job.sender, "tts:done");
}

/** Lee con la voz de Windows. */
function playSapi(job, text, voice, rate) {
  try {
    const file = voiceTempFile(`voz-${Date.now()}-${job.id}.txt`);
    job.file = file;
    fs.writeFileSync(file, text, "utf8");

    const args = ["-File", scriptPath(), "-TextFile", file, "-Rate", String(Math.round(rate ?? 0))];
    if (voice) args.push("-Voice", voice);

    const proc = runPowerShell(args);
    proc.__zoraqJob = job;
    job.proc = proc;
    speech = proc;
    proc.stdout?.on("data", () => {});
    proc.stderr?.on("data", (chunk) => logLine("voz", chunk.toString("utf8")));
    proc.on("error", (error) => {
      logLine("voz", error?.message || "error");
      if (speech === proc) speech = null;
      finishSpeechJob(job);
    });
    proc.on("close", () => {
      if (speech === proc) speech = null;
      finishSpeechJob(job);
    });
  } catch (error) {
    logLine("voz", `voz de Windows: ${error?.message || error}`);
    finishSpeechJob(job);
  }
}

/** Reproduce un WAV ya sintetizado (voz neuronal de Gemini). */
function playWav(job, file) {
  try {
    const proc = runPowerShell(["-File", wavPlayerPath(), "-AudioFile", file]);
    proc.__zoraqJob = job;
    job.proc = proc;
    speech = proc;
    proc.stdout?.on("data", () => {});
    proc.stderr?.on("data", (chunk) => logLine("voz", chunk.toString("utf8")));
    proc.on("error", (error) => {
      logLine("voz", error?.message || "error");
      if (speech === proc) speech = null;
      finishSpeechJob(job);
    });
    proc.on("close", () => {
      if (speech === proc) speech = null;
      finishSpeechJob(job);
    });
  } catch (error) {
    logLine("voz", `reproductor WAV: ${error?.message || error}`);
    finishSpeechJob(job);
  }
}

ipcMain.handle("tts:speak", async (event, options) => {
  if (process.platform !== "win32" || !options?.text) return { ok: false };
  stopSpeech(true); // si estaba hablando algo anterior, se sustituye sin avisar
  const sender = event.sender;

  const job = {
    id: ++speechSeq,
    controller: new AbortController(),
    proc: null,
    file: null,
    done: false,
    silent: false,
    finished: false,
    sender,
  };
  speechJob = job;
  broadcastSpeechState();

  const text = String(options.text);
  const rate = Math.max(-10, Math.min(10, Math.round(Number(options.rate) || 0)));
  const chosen = String(options.voice || "");
  const providerId = providers.normalizeId(options.provider);
  const wantsNeural =
    providerId === "gemini" && (chosen.startsWith("gemini:") || (!chosen && Boolean(options.apiKey)));

  if (!wantsNeural) {
    playSapi(job, text, chosen, rate);
    return { ok: true, engine: "sapi" };
  }

  const voiceName = chosen.startsWith("gemini:") ? chosen.slice(7) : "Kore";
  try {
    const audio = await gemini().synthesizeSpeech({
      apiKey: options.apiKey,
      text,
      voice: voiceName,
      style: speechStyle(rate),
      signal: job.controller.signal,
      endpoint: options.endpoint,
    });
    if (speechJob !== job || job.silent) {
      finishSpeechJob(job);
      return { ok: false, aborted: true };
    }
    const file = voiceTempFile(`voz-${Date.now()}-${job.id}.wav`);
    job.file = file;
    fs.writeFileSync(file, audio.data);
    playWav(job, file);
    return { ok: true, engine: "gemini", model: audio.model };
  } catch (error) {
    if (speechJob !== job || job.silent || error?.name === "AbortError") {
      finishSpeechJob(job);
      return { ok: false, aborted: true };
    }
    // Sin conexión, sin cuota o sin clave: habla la voz de Windows para no quedarse mudo.
    logLine("voz", `Gemini TTS: ${error?.message || error}. Uso la voz de Windows.`);
    if (job.file) {
      try {
        fs.unlinkSync(job.file);
      } catch {
        /* no llegó a escribirse */
      }
      job.file = null;
    }
    playSapi(job, text, chosen.startsWith("gemini:") ? "" : chosen, rate);
    return { ok: true, engine: "sapi", fallback: true };
  }
});

ipcMain.handle("tts:stop", () => {
  stopSpeech();
  return { ok: true };
});

ipcMain.handle("tts:speaking", () => ({ ok: true, speaking: Boolean(speech || speechJob) }));

/* ---------------- Archivos del equipo ---------------- */

const HOME = os.homedir();
const SEARCH_ROOTS = ["Desktop", "Documents", "Downloads", "Pictures", "Videos", "Music", "OneDrive"]
  .map((name) => path.join(HOME, name))
  .filter((dir) => {
    try {
      return fs.statSync(dir).isDirectory();
    } catch {
      return false;
    }
  });

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".cache",
  ".vscode",
  "AppData",
  "venv",
  "__pycache__",
  ".next",
  "target",
  "$RECYCLE.BIN",
  "System Volume Information",
]);

function plainText(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Nombres en español para las carpetas del sistema.
const FOLDER_ALIASES = {
  escritorio: "Desktop",
  desktop: "Desktop",
  documentos: "Documents",
  documents: "Documents",
  descargas: "Downloads",
  descarga: "Downloads",
  downloads: "Downloads",
  fotos: "Pictures",
  foto: "Pictures",
  imagenes: "Pictures",
  pictures: "Pictures",
  videos: "Videos",
  musica: "Music",
  music: "Music",
  onedrive: "OneDrive",
};

function scoreName(name, needle) {
  const value = plainText(name);
  if (!value.includes(needle)) return 0;
  if (value === needle) return 130;
  if (value.startsWith(needle)) return 120;
  if (value.includes(` ${needle}`)) return 110;
  return 90;
}

/** Busca por nombre en las carpetas personales. No entra en AppData ni en nodos pesados. */
async function searchFiles(query, options = {}) {
  const needle = plainText(query);
  if (needle.length < 2) return [];

  const limit = Math.min(Number(options.limit) || 15, 40);
  const foldersOnly = options.foldersOnly === true;
  const deadline = Date.now() + (Number(options.timeLimit) || 8000);
  const results = [];
  const queue = SEARCH_ROOTS.map((dir) => ({ dir, depth: 0 }));

  // "abre la carpeta de fotos" debe encontrar Pictures.
  const alias = FOLDER_ALIASES[needle];
  if (alias) {
    const dir = path.join(HOME, alias);
    try {
      if (fs.statSync(dir).isDirectory()) results.push({ name: alias, path: dir, isDir: true, score: 200 });
    } catch {
      /* la carpeta no existe en este equipo */
    }
  }

  while (queue.length && results.length < limit * 4 && Date.now() < deadline) {
    const { dir, depth } = queue.shift();

    let entries;
    try {
      entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      const isDir = entry.isDirectory();

      if (!foldersOnly || isDir) {
        const score = scoreName(entry.name, needle);
        if (score > 0) results.push({ name: entry.name, path: full, isDir, score });
      }

      if (isDir && depth < 6 && !SKIP_DIRS.has(entry.name)) {
        queue.push({ dir: full, depth: depth + 1 });
      }
    }
  }

  results.sort((a, b) => b.score - a.score || a.name.length - b.name.length);
  return results.slice(0, limit).map(({ name, path: fullPath, isDir }) => ({ name, path: fullPath, isDir }));
}

ipcMain.handle("files:search", async (_event, query, options) => {
  try {
    const results = await searchFiles(String(query ?? ""), options ?? {});
    return { ok: true, results };
  } catch (error) {
    logLine("búsqueda", error?.message || "No se pudo buscar.");
    return { ok: false, error: error?.message || "No se pudo buscar." };
  }
});

ipcMain.handle("files:open", async (_event, target) => {
  if (typeof target !== "string" || !target) return { ok: false, error: "Ruta no válida." };
  try {
    await fs.promises.stat(target);
    const problem = await shell.openPath(target);
    return { ok: !problem, error: problem || undefined };
  } catch (error) {
    return { ok: false, error: error?.message || "No se pudo abrir." };
  }
});

ipcMain.handle("files:reveal", (_event, target) => {
  if (typeof target !== "string" || !target) return { ok: false };
  try {
    shell.showItemInFolder(target);
    return { ok: true };
  } catch (error) {
    logLine("archivos", `mostrar: ${error?.message || error}`);
    return { ok: false, error: error?.message || "No se pudo mostrar el archivo." };
  }
});

ipcMain.handle("files:roots", () => SEARCH_ROOTS.map((dir) => path.basename(dir)));

/* ---------------- Registros (logs) ---------------- */

const LOG_DIR = () => path.join(app.getPath("userData"), "logs");
const LOG_FILE = () => path.join(LOG_DIR(), "zoraq.log");
const LOG_MAX = 512 * 1024;

/** Quita secretos y saltos de línea antes de escribir en el registro. */
function sanitizeLog(value) {
  return String(value ?? "")
    .replace(/\bAIza[0-9A-Za-z_-]{10,}\b/g, "AIza…[oculta]")
    .replace(/([?&]key=)[^&\s]+/gi, "$1[oculta]")
    .replace(/(x-goog-api-key["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, "$1[oculta]")
    .replace(/((?:api[_-]?key|apikey)["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, "$1[oculta]")
    .replace(/([?&](?:access_token|token)=)[^&\s]+/gi, "$1[oculta]")
    .replace(/\bsk-ant-[A-Za-z0-9_-]{8,}\b/g, "sk-ant…[oculta]")
    .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, "sk…[oculta]")
    .replace(/(authorization["']?\s*[:=]\s*["']?)\s*bearer\s+[^\s"',}]+/gi, "$1Bearer [oculta]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 2000);
}

/** Guarda una línea de registro. Nunca lanza error. */
function logLine(scope, message) {
  try {
    fs.mkdirSync(LOG_DIR(), { recursive: true });
    const file = LOG_FILE();
    try {
      if (fs.statSync(file).size > LOG_MAX) {
        const backup = `${file}.1`;
        try {
          fs.unlinkSync(backup);
        } catch {
          /* no había copia anterior */
        }
        fs.renameSync(file, backup);
      }
    } catch {
      /* el archivo aún no existe */
    }
    const cleanScope = String(scope || "app").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "app";
    const line = `${new Date().toISOString()} [${cleanScope}] ${sanitizeLog(message)}\n`;
    fs.appendFileSync(file, line, "utf8");
  } catch {
    /* sin permisos: se sigue sin registro */
  }
}

ipcMain.handle("log:write", (_event, { scope, message } = {}) => {
  logLine(scope || "app", message || "");
  return { ok: true };
});

/* ---------------- Proveedores de IA: configuración segura local ---------------- */

ipcMain.handle("appearance:get", () => ({
  ok: true,
  iconDataUrl: appearance.iconDataUrl || null,
  vars: appearance.vars || null,
  theme: appearance.theme,
}));

ipcMain.handle("appearance:save", (_event, data = {}) => {
  if (!data || typeof data !== "object") return { ok: false, error: "Datos no válidos." };
  let iconChanged = false;
  if (Object.prototype.hasOwnProperty.call(data, "iconDataUrl")) {
    const raw = data.iconDataUrl;
    if (raw === null || raw === "") {
      appearance.iconDataUrl = null;
      appearanceIcon = null;
      iconChanged = true;
    } else if (typeof raw === "string" && raw.startsWith("data:image/") && raw.length < 2000000) {
      const img = nativeImage.createFromDataURL(raw);
      if (img.isEmpty()) return { ok: false, error: "La imagen del icono no es válida." };
      appearance.iconDataUrl = raw;
      appearanceIcon = img;
      iconChanged = true;
    } else {
      return { ok: false, error: "La imagen del icono no es válida o es demasiado grande." };
    }
  }
  if (data.vars && typeof data.vars === "object") {
    appearance.vars = cleanAppearanceVars(data.vars);
  }
  if (data.theme === "light" || data.theme === "dark") appearance.theme = data.theme;
  saveAppearance();
  if (iconChanged) applyIconToAllWindows();
  broadcastAppearance();
  return { ok: true };
});

ipcMain.handle("providers:catalog", () => ({ ok: true, providers: providers.catalog() }));

ipcMain.handle("providers:load", () => {
  try {
    return { ok: true, ...secureStore.load() };
  } catch (error) {
    logLine("proveedores", `cargar: ${error?.message || error}`);
    return { ok: false, error: "No se pudo leer la configuración de proveedores." };
  }
});

ipcMain.handle("providers:save", (_event, data = {}) => {
  try {
    return { ok: true, ...secureStore.save(data) };
  } catch (error) {
    logLine("proveedores", `guardar: ${error?.message || error}`);
    return { ok: false, error: "No se pudo guardar la configuración de proveedores." };
  }
});

/* ---------------- Actualizaciones ---------------- */

ipcMain.handle("updater:check", async (_event, options = {}) => {
  try {
    const manifestUrl =
      typeof options?.manifestUrl === "string" && options.manifestUrl.trim()
        ? options.manifestUrl.trim()
        : updater.DEFAULT_MANIFEST_URL;
    return await updater.checkForUpdates({ manifestUrl, currentVersion: app.getVersion() });
  } catch (error) {
    logLine("actualizador", error?.message || "error al comprobar");
    return { ok: false, error: error?.message || "No se pudo comprobar la actualización." };
  }
});

ipcMain.handle("updater:download", async (_event, options = {}) => {
  try {
    return await updater.downloadUpdate(options);
  } catch (error) {
    logLine("actualizador", error?.message || "error al descargar");
    return { ok: false, error: error?.message || "No se pudo descargar la actualización." };
  }
});

ipcMain.handle("updater:install", async (_event, filePath) => {
  try {
    return await updater.installUpdate({ filePath });
  } catch (error) {
    logLine("actualizador", error?.message || "error al aplicar");
    return { ok: false, error: error?.message || "No se pudo aplicar la actualización." };
  }
});

ipcMain.handle("app:version", () => ({
  ok: true,
  version: app.getVersion(),
  platform: process.platform,
  arch: process.arch,
}));

ipcMain.handle("logs:open", () => {
  try {
    fs.mkdirSync(LOG_DIR(), { recursive: true });
    shell.openPath(LOG_DIR());
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || "No se pudo abrir la carpeta." };
  }
});

/* ---------------- Portapapeles ---------------- */

ipcMain.handle("clipboard:read", async () => {
  try {
    // En algunas versiones de Electron la lectura del portapapeles es asíncrona.
    const text = await clipboard.readText();
    return { ok: true, text: String(text ?? "") };
  } catch (error) {
    logLine("portapapeles", `leer: ${error?.message || "error"}`);
    return { ok: false, error: error?.message || "No se pudo leer el portapapeles." };
  }
});

ipcMain.handle("clipboard:write", async (_event, text) => {
  try {
    await clipboard.writeText(String(text ?? ""));
    return { ok: true };
  } catch (error) {
    logLine("portapapeles", `escribir: ${error?.message || "error"}`);
    return { ok: false, error: error?.message || "No se pudo escribir en el portapapeles." };
  }
});

ipcMain.handle("clipboard:clear", () => {
  try {
    clipboard.clear();
    return { ok: true };
  } catch (error) {
    logLine("portapapeles", `limpiar: ${error?.message || "error"}`);
    return { ok: false, error: error?.message || "No se pudo limpiar el portapapeles." };
  }
});

/* ---------------- Control del sistema ---------------- */

const VOLUME_KEYS = { up: 175, down: 174, mute: 173 };

const APPS = [
  { id: "notepad", label: "Notas", target: "notepad.exe" },
  { id: "calc", label: "Calculadora", target: "calc.exe" },
  { id: "explorer", label: "Explorador", target: "explorer.exe" },
  { id: "settings", label: "Configuración", target: "ms-settings:" },
  { id: "paint", label: "Paint", target: "mspaint.exe" },
  { id: "control", label: "Panel de control", target: "control.exe" },
];

function startDetached(target) {
  return new Promise((resolve) => {
    const value = String(target || "").trim();
    if (!value) {
      resolve({ ok: false, error: "Falta la aplicación." });
      return;
    }
    // 1) Rutas y accesos directos (.lnk): ShellExecute los abre directamente.
    if (/^[a-zA-Z]:[\\/]/.test(value) || /^\\\\/.test(value) || path.isAbsolute(value)) {
      shell
        .openPath(value)
        .then((problem) => resolve(problem ? { ok: false, error: problem } : { ok: true }))
        .catch((error) => resolve({ ok: false, error: error?.message || String(error) }));
      return;
    }
    // 2) Protocolos y URL (spotify:, ms-settings:, steam://): los abre Windows.
    if (/^[a-z][a-z0-9+.-]*:(?!\\)/i.test(value)) {
      shell
        .openExternal(value)
        .then(() => resolve({ ok: true }))
        .catch((error) => resolve({ ok: false, error: error?.message || String(error) }));
      return;
    }
    // 3) Nombres de programa (chrome, winword, notepad.exe): Start-Process usa
    //    ShellExecute y resuelve las rutas de Windows. Sin consola y sin admin.
    const quoted = `'${value.replace(/'/g, "''")}'`;
    try {
      const child = runPowerShell(["-Command", `Start-Process -FilePath ${quoted} -ErrorAction Stop`]);
      child.on("error", (error) => resolve({ ok: false, error: error.message }));
      child.on("exit", (code) =>
        resolve(code === 0 ? { ok: true } : { ok: false, error: `No se pudo abrir «${value}».` }),
      );
    } catch (error) {
      resolve({ ok: false, error: error?.message || "No se pudo abrir." });
    }
  });
}

ipcMain.handle("system:apps", () => ({ ok: true, apps: APPS }));

ipcMain.handle("system:volume", (_event, action) => {
  if (process.platform !== "win32") return { ok: false, error: "Solo en Windows." };
  const code = VOLUME_KEYS[action];
  if (!code) return { ok: false, error: "Acción de volumen desconocida." };
  try {
    spawn(
      "powershell.exe",
      ["-NoProfile", "-Command", `(New-Object -ComObject WScript.Shell).SendKeys([char]${code})`],
      { windowsHide: true },
    ).on("error", (error) => logLine("sistema", `volumen: ${error.message}`));
    return { ok: true };
  } catch (error) {
    logLine("sistema", `volumen: ${error?.message}`);
    return { ok: false, error: error?.message || "No se pudo cambiar el volumen." };
  }
});

ipcMain.handle("system:lock", async () => {
  if (process.platform !== "win32") return { ok: false, error: "Solo en Windows." };
  let answer = null;
  try {
    answer = await dialog.showMessageBox({
      type: "question",
      buttons: ["Cancelar", "Bloquear"],
      defaultId: 0,
      cancelId: 0,
      title: "Bloquear sesión",
      message: "¿Bloquear tu sesión de Windows ahora?",
    });
  } catch (error) {
    logLine("sistema", `diálogo de bloqueo: ${error?.message || error}`);
    return { ok: false, error: "No se pudo mostrar la confirmación." };
  }
  if (answer.response !== 1) return { ok: false, cancelled: true };
  try {
    const proc = spawn("rundll32.exe", ["user32.dll,LockWorkStation"], { detached: true, windowsHide: true });
    proc.on("error", (error) => logLine("sistema", `bloquear: ${error?.message || error}`));
    proc.unref();
    return { ok: true };
  } catch (error) {
    logLine("sistema", `bloquear: ${error?.message}`);
    return { ok: false, error: error?.message || "No se pudo bloquear la sesión." };
  }
});

ipcMain.handle("system:open-app", async (_event, id) => {
  if (process.platform !== "win32") return { ok: false, error: "Solo en Windows." };
  const appInfo = APPS.find((item) => item.id === id);
  if (!appInfo) return { ok: false, error: "Aplicación desconocida." };
  const result = await startDetached(appInfo.target);
  if (!result.ok) logLine("sistema", `abrir ${id}: ${result.error}`);
  return result;
});

/** Ejecuta un comando con confirmación previa. Devuelve la salida. */
ipcMain.handle("system:run", async (event, { command, label } = {}) => {
  const value = String(command ?? "").trim();
  if (!value) return { ok: false, error: "Comando vacío." };
  if (value.length > 800) return { ok: false, error: "El comando es demasiado largo." };

  const owner = BrowserWindow.fromWebContents(event.sender);
  const options = {
    type: "warning",
    buttons: ["Cancelar", "Ejecutar"],
    defaultId: 0,
    cancelId: 0,
    title: "Comando del sistema",
    message: `¿Ejecutar «${label || value}»?`,
    detail: `Comando:\n${value}`,
    noLink: true,
  };
  const answer = owner ? await dialog.showMessageBox(owner, options) : await dialog.showMessageBox(options);
  if (answer.response !== 1) return { ok: false, cancelled: true };

  return new Promise((resolve) => {
    execFile("cmd.exe", ["/c", value], { windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      const output = `${stdout || ""}${stderr || ""}`.trim();
      if (error) {
        logLine("sistema", `comando falló: ${value} — ${error.message}`);
        resolve({ ok: false, error: error.message, output: output.slice(0, 4000) });
      } else {
        resolve({ ok: true, output: output.slice(0, 4000) });
      }
    });
  });
});

/* ---------------- Buscar y abrir aplicaciones ---------------- */

const START_MENUS = [
  process.env.APPDATA ? path.join(process.env.APPDATA, "Microsoft", "Windows", "Start Menu", "Programs") : "",
  process.env.ProgramData
    ? path.join(process.env.ProgramData, "Microsoft", "Windows", "Start Menu", "Programs")
    : "",
].filter(Boolean);

let shortcutCache = { at: 0, items: [] };

function collectShortcuts(dir, depth, out) {
  if (depth > 4 || out.length > 4000) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectShortcuts(full, depth + 1, out);
    else if (/\.lnk$/i.test(entry.name)) out.push({ name: entry.name.replace(/\.lnk$/i, ""), path: full });
  }
}

function startMenuShortcuts() {
  if (Date.now() - shortcutCache.at < 120000) return shortcutCache.items;
  const items = [];
  for (const dir of START_MENUS) collectShortcuts(dir, 0, items);
  shortcutCache = { at: Date.now(), items };
  return items;
}

// Atajos directos para las apps más pedidas, por si no hay acceso en el menú Inicio.
const KNOWN_APP_TARGETS = {
  steam: "steam://open/main",
  discord: "discord://",
  spotify: "spotify:",
  whatsapp: "whatsapp:",
  telegram: "tg://",
  chrome: "chrome",
  edge: "msedge",
  navegador: "msedge",
  explorer: "explorer.exe",
  explorador: "explorer.exe",
  notepad: "notepad.exe",
  notas: "notepad.exe",
  calculadora: "calc.exe",
  calc: "calc.exe",
  paint: "mspaint.exe",
  configuracion: "ms-settings:",
  ajustes: "ms-settings:",
  settings: "ms-settings:",
  calculator: "calc.exe",
  notepad: "notepad.exe",
  "file explorer": "explorer.exe",
  "file manager": "explorer.exe",
  "control panel": "control.exe",
  browser: "msedge",
  cmd: "cmd.exe",
  terminal: "wt.exe",
  word: "winword",
  excel: "excel",
  powerpoint: "powerpnt",
  onedrive: "onedrive",
};

function findApp(name) {
  const needle = plainText(name);
  if (!needle) return null;

  const shortcuts = startMenuShortcuts();
  const matches = shortcuts
    .map((item) => ({ ...item, key: plainText(item.name) }))
    .filter((item) => item.key.includes(needle) || needle.includes(item.key))
    .sort((a, b) => a.key.length - b.key.length);

  if (matches.length) return { name: matches[0].name, path: matches[0].path };

  const target = KNOWN_APP_TARGETS[needle];
  if (target) return { name: name.trim(), path: target };

  return null;
}

ipcMain.handle("system:find-app", (_event, name) => {
  const found = findApp(String(name || ""));
  return found ? { ok: true, name: found.name } : { ok: false };
});

ipcMain.handle("system:open-app-name", async (_event, name) => {
  if (process.platform !== "win32") return { ok: false, error: "Solo en Windows." };
  const query = String(name || "").trim();
  if (!query) return { ok: false, error: "Falta el nombre de la app." };

  const found = findApp(query);
  if (!found) {
    logLine("sistema", `no encuentro la app «${query}»`);
    return { ok: false, error: `No encuentro «${query}».` };
  }

  const result = await startDetached(found.path);
  if (!result.ok) {
    logLine("sistema", `abrir ${query}: ${result.error}`);
    return { ok: false, error: result.error || "No se pudo abrir." };
  }
  logLine("sistema", `abierta ${found.name}`);
  return { ok: true, name: found.name };
});

/* ---------------- Notas y recordatorios ---------------- */

const NOTES_FILE = () => path.join(app.getPath("userData"), "notes.json");
const reminderTimers = new Map();

function readNotes() {
  try {
    const raw = fs.readFileSync(NOTES_FILE(), "utf8");
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeNotes(list) {
  const file = NOTES_FILE();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const data = JSON.stringify(list, null, 2);
  const tmp = `${file}.tmp`;
  try {
    // Escritura atómica: si la app se cierra a mitad, la nota anterior sigue intacta.
    fs.writeFileSync(tmp, data, "utf8");
    fs.renameSync(tmp, file);
  } catch {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* sin resto temporal */
    }
    fs.writeFileSync(file, data, "utf8");
  }
}

function scheduleReminder(item) {
  if (!item || item.type !== "reminder" || item.done || !item.due) return;
  if (reminderTimers.has(item.id)) clearTimeout(reminderTimers.get(item.id));
  const delay = Math.max(0, Math.min(item.due - Date.now(), 2 ** 31 - 1));
  const timer = setTimeout(() => {
    reminderTimers.delete(item.id);
    try {
      if (Notification.isSupported()) {
        new Notification({ title: "Zoraq — recordatorio", body: item.text }).show();
      }
    } catch (error) {
      logLine("recordatorio", `aviso: ${error?.message || error}`);
    }
    if (widget) safeSend(widget.webContents, "notes:due", { id: item.id, text: item.text });
    logLine("recordatorio", item.text);
  }, delay);
  reminderTimers.set(item.id, timer);
}

function scheduleAllReminders() {
  for (const item of readNotes()) scheduleReminder(item);
}

ipcMain.handle("notes:list", () => {
  try {
    return { ok: true, notes: readNotes() };
  } catch (error) {
    logLine("notas", `listar: ${error?.message || error}`);
    return { ok: false, error: "No se pudieron leer las notas.", notes: [] };
  }
});

ipcMain.handle("notes:add", (_event, params = {}) => {
  const { text, type, due } = params ?? {};
  const value = String(text ?? "").trim();
  if (!value) return { ok: false, error: "La nota está vacía." };
  const item = {
    id: `n${Date.now()}${Math.random().toString(16).slice(2, 6)}`,
    type: type === "reminder" ? "reminder" : "note",
    text: value.slice(0, 4000),
    due: type === "reminder" && Number(due) ? Number(due) : null,
    done: false,
    createdAt: Date.now(),
  };
  try {
    const list = readNotes();
    list.push(item);
    writeNotes(list);
    scheduleReminder(item);
    return { ok: true, note: item };
  } catch (error) {
    logLine("notas", `guardar: ${error?.message || error}`);
    return { ok: false, error: "No se pudo guardar la nota." };
  }
});

ipcMain.handle("notes:update", (_event, params = {}) => {
  const { id, patch } = params ?? {};
  try {
    const list = readNotes();
    const item = list.find((note) => note.id === id);
    if (!item) return { ok: false, error: "No existe la nota." };
    const changes = patch && typeof patch === "object" ? patch : {};
    if (typeof changes.text === "string") item.text = changes.text.trim().slice(0, 4000) || item.text;
    if (typeof changes.done === "boolean") item.done = changes.done;
    if (changes.type !== undefined) item.type = changes.type === "reminder" ? "reminder" : "note";
    if (changes.due !== undefined) item.due = Number(changes.due) ? Number(changes.due) : null;
    writeNotes(list);
    if (reminderTimers.has(id)) {
      clearTimeout(reminderTimers.get(id));
      reminderTimers.delete(id);
    }
    scheduleReminder(item);
    return { ok: true, note: item };
  } catch (error) {
    logLine("notas", `actualizar: ${error?.message || error}`);
    return { ok: false, error: "No se pudo actualizar la nota." };
  }
});

ipcMain.handle("notes:delete", (_event, id) => {
  try {
    writeNotes(readNotes().filter((note) => note.id !== id));
    if (reminderTimers.has(id)) {
      clearTimeout(reminderTimers.get(id));
      reminderTimers.delete(id);
    }
    return { ok: true };
  } catch (error) {
    logLine("notas", `borrar: ${error?.message || error}`);
    return { ok: false, error: "No se pudo borrar la nota." };
  }
});

/* ---------------- Captura de pantalla ---------------- */

async function grabScreen(rect) {
  const display = screen.getPrimaryDisplay();
  const scale = display.scaleFactor || 1;
  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: {
      width: Math.round(display.bounds.width * scale),
      height: Math.round(display.bounds.height * scale),
    },
  });
  if (!sources.length) throw new Error("No se encontró ninguna pantalla.");
  let image = sources[0].thumbnail;
  if (!image || image.isEmpty()) throw new Error("La captura salió vacía.");

  if (rect) {
    const x = Math.max(0, Math.round(rect.x * scale));
    const y = Math.max(0, Math.round(rect.y * scale));
    const width = Math.max(1, Math.round(rect.width * scale));
    const height = Math.max(1, Math.round(rect.height * scale));
    image = image.crop({ x, y, width, height });
  }
  return image;
}

function toCaptureResult(image, name) {
  const png = image.toPNG();
  const jpeg = image.toJPEG(88);
  const useJpeg = jpeg.length < png.length;
  return {
    ok: true,
    name: name || `captura-${Date.now()}.${useJpeg ? "jpg" : "png"}`,
    mimeType: useJpeg ? "image/jpeg" : "image/png",
    data: (useJpeg ? jpeg : png).toString("base64"),
  };
}

ipcMain.handle("screen:capture", async (_event, { mode } = {}) => {
  try {
    if (mode === "region") {
      if (captureOverlay && !captureOverlay.isDestroyed()) captureOverlay.close();
      return await new Promise((resolve) => {
        const display = screen.getPrimaryDisplay();
        const win = new BrowserWindow({
          x: display.bounds.x,
          y: display.bounds.y,
          width: display.bounds.width,
          height: display.bounds.height,
          frame: false,
          transparent: true,
          backgroundColor: "#00000000",
          hasShadow: false,
          roundedCorners: false,
          thickFrame: false,
          resizable: false,
          movable: false,
          skipTaskbar: true,
          alwaysOnTop: true,
          fullscreen: false,
          show: false,
          webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            contextIsolation: true,
            nodeIntegration: false,
          },
        });
        captureOverlay = win;
        let settled = false;

        const cleanup = () => {
          ipcMain.removeListener("capture:selected", onSelected);
          ipcMain.removeListener("capture:cancel", onCancel);
          if (captureOverlay === win) captureOverlay = null;
        };

        const finish = async (rect) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (!win.isDestroyed()) {
            win.hide();
            setTimeout(() => {
              if (!win.isDestroyed()) win.close();
            }, 120);
          }
          if (!rect || rect.width < 6 || rect.height < 6) {
            resolve({ ok: false, cancelled: true });
            return;
          }
          try {
            await new Promise((done) => setTimeout(done, 220));
            const image = await grabScreen(rect);
            resolve(toCaptureResult(image));
          } catch (error) {
            logLine("captura", error?.message || "error");
            resolve({ ok: false, error: error?.message || "No se pudo capturar." });
          }
        };

        function onSelected(event, rect) {
          if (event.sender !== win.webContents) return;
          void finish(rect);
        }
        function onCancel(event) {
          if (event && event.sender !== win.webContents) return;
          void finish(null);
        }

        ipcMain.on("capture:selected", onSelected);
        ipcMain.on("capture:cancel", onCancel);

        win.setAlwaysOnTop(true, "screen-saver");
        win.webContents.on("did-fail-load", (_e, code, desc) => {
          logLine("captura", `carga falló ${code} ${desc}`);
          void finish(null);
        });
        win.once("ready-to-show", () => {
          if (win.isDestroyed() || settled) return;
          win.show();
          win.focus();
        });
        win.once("closed", () => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ ok: false, cancelled: true });
        });
        win.loadFile(path.join(RENDERER_DIR, "capture.html")).catch((error) => {
          logLine("captura", `no se pudo abrir la ventana: ${error?.message || error}`);
          void finish(null);
        });
      });
    }

    const image = await grabScreen(null);
    return toCaptureResult(image);
  } catch (error) {
    logLine("captura", error?.message || "error");
    return { ok: false, error: error?.message || "No se pudo capturar la pantalla." };
  }
});

/* ---------------- Asistente del equipo: pantalla, ratón y teclado ---------------- */

// Captura para la IA: JPEG reducido (máximo 1280 px de ancho) y tamaño de la pantalla
// en píxeles físicos para traducir las coordenadas que devuelve el modelo.
ipcMain.handle("assistant:screenshot", async () => {
  try {
    const display = screen.getPrimaryDisplay();
    const scale = display.scaleFactor || 1;
    const width = Math.max(1, Math.round(display.bounds.width * scale));
    const height = Math.max(1, Math.round(display.bounds.height * scale));
    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: { width, height },
    });
    if (!sources.length) return { ok: false, error: "No se encontró ninguna pantalla." };
    let image = sources[0].thumbnail;
    if (!image || image.isEmpty()) return { ok: false, error: "La captura salió vacía." };
    const original = image.getSize();
    if (original.width > 1280) image = image.resize({ width: 1280, quality: "good" });
    const size = image.getSize();
    const jpeg = image.toJPEG(72);
    const cursor = screen.getCursorScreenPoint();
    return {
      ok: true,
      data: jpeg.toString("base64"),
      mimeType: "image/jpeg",
      width: size.width,
      height: size.height,
      screenWidth: width,
      screenHeight: height,
      cursor: { x: Math.round(cursor.x * scale), y: Math.round(cursor.y * scale) },
    };
  } catch (error) {
    logLine("pantalla", error?.message || "error");
    return { ok: false, error: "No se pudo capturar la pantalla." };
  }
});

// Una acción de ratón o teclado. Las coordenadas llegan en píxeles de la última captura
// y se pasan a píxeles físicos de la pantalla principal.
ipcMain.handle("assistant:act", async (_event, params = {}) => {
  const action = params?.action && typeof params.action === "object" ? params.action : null;
  if (!action) return { ok: false, error: "Acción no válida." };
  try {
    const display = screen.getPrimaryDisplay();
    const scale = display.scaleFactor || 1;
    const screenW = Math.max(1, Math.round(display.bounds.width * scale));
    const screenH = Math.max(1, Math.round(display.bounds.height * scale));
    const imageW = Number(params?.image?.width) > 0 ? Number(params.image.width) : screenW;
    const imageH = Number(params?.image?.height) > 0 ? Number(params.image.height) : screenH;
    const scaleX = screenW / imageW;
    const scaleY = screenH / imageH;
    const type = String(action.accion || action.op || "").toLowerCase();
    const scaled = { ...action, accion: type };
    const coord = (value, factor, max) => {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new Error("Faltan coordenadas.");
      return Math.max(0, Math.min(max - 1, Math.round(n * factor)));
    };
    if (["mover", "clic", "scroll"].includes(type)) {
      scaled.x = coord(action.x, scaleX, screenW);
      scaled.y = coord(action.y, scaleY, screenH);
    }
    if (type === "arrastrar") {
      scaled.x1 = coord(action.x1, scaleX, screenW);
      scaled.y1 = coord(action.y1, scaleY, screenH);
      scaled.x2 = coord(action.x2, scaleX, screenW);
      scaled.y2 = coord(action.y2, scaleY, screenH);
    }
    // Al escribir se usa el portapapeles para pegar: se devuelve su texto al terminar.
    const previousClipboard = type === "escribir" ? clipboard.readText() : null;
    await assistant.runAction(scaled);
    if (previousClipboard !== null) {
      setTimeout(() => {
        try {
          clipboard.writeText(previousClipboard);
        } catch {
          /* sin portapapeles */
        }
      }, 500);
    }
    return { ok: true };
  } catch (error) {
    logLine("asistente", error?.message || "error");
    return { ok: false, error: error?.message || "No se pudo hacer la acción." };
  }
});

ipcMain.handle("web:search", async (_event, query) => assistant.searchWeb(query));
ipcMain.handle("web:page", async (_event, url) => assistant.readPage(url));

/* ---------------- Google Workspace: OAuth local y herramientas ---------------- */

ipcMain.handle("google:status", async (_event, options = {}) =>
  google.status(options?.enabled && typeof options.enabled === "object" ? options.enabled : {}),
);

ipcMain.handle("google:configure", async (_event, data = {}) => {
  try {
    return google.configure(data && typeof data === "object" ? data : {});
  } catch (error) {
    logLine("google", error?.message || "configurar");
    return { ok: false, error: error?.message || "No se pudieron guardar las credenciales de Google." };
  }
});

ipcMain.handle("google:import-credentials", async (_event, data) => {
  try {
    return google.importCredentials(data);
  } catch (error) {
    logLine("google", error?.message || "importar");
    return { ok: false, error: error?.message || "No se pudo importar credentials.json." };
  }
});

ipcMain.handle("google:connect", async (_event, options = {}) => {
  try {
    return await google.connect(options?.enabled && typeof options.enabled === "object" ? options.enabled : {});
  } catch (error) {
    logLine("google", error?.message || "conectar");
    return { ok: false, error: error?.message || "No se pudo conectar con Google." };
  }
});

ipcMain.handle("google:disconnect", async () => {
  try {
    return await google.disconnect();
  } catch (error) {
    logLine("google", error?.message || "desconectar");
    return { ok: false, error: "No se pudo desconectar de Google." };
  }
});

ipcMain.handle("assistant:google", async (_event, params = {}) => {
  try {
    return await assistant.runGoogleAction(params);
  } catch (error) {
    logLine("google", error?.message || "acción");
    return { ok: false, error: error?.message || "No se pudo completar la acción de Google." };
  }
});

/* ---------------- Leer .docx, .xlsx y código ---------------- */

function readZip(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error("El archivo comprimido no es válido.");
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("El archivo comprimido no es válido.");
  const count = Math.min(buf.readUInt16LE(eocd + 10), 5000);
  let offset = buf.readUInt32LE(eocd + 16);
  const entries = {};

  for (let i = 0; i < count; i++) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buf.readUInt16LE(offset + 10);
    const size = buf.readUInt32LE(offset + 20);
    const nameLength = buf.readUInt16LE(offset + 28);
    const extraLength = buf.readUInt16LE(offset + 30);
    const commentLength = buf.readUInt16LE(offset + 32);
    const localOffset = buf.readUInt32LE(offset + 42);
    if (offset + 46 + nameLength > buf.length) break;
    // PowerShell comprime con «\\»: se pasa a «/» para que valga cualquier ZIP.
    const name = buf
      .subarray(offset + 46, offset + 46 + nameLength)
      .toString("utf8")
      .replace(/\\/g, "/");

    offset += 46 + nameLength + extraLength + commentLength;
    if (localOffset + 30 > buf.length) continue;
    const localNameLength = buf.readUInt16LE(localOffset + 26);
    const localExtraLength = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    if (start < 0 || start > buf.length) continue;
    const end = Math.min(buf.length, start + size);
    entries[name] = { method, data: buf.subarray(start, end) };
  }
  return entries;
}

function zipText(entries, name) {
  const entry = entries[name];
  if (!entry) return "";
  let raw;
  if (entry.method === 0) raw = entry.data;
  else if (entry.method === 8) {
    try {
      raw = zlib.inflateRawSync(entry.data, { maxOutputLength: 64 * 1024 * 1024 });
    } catch {
      throw new Error("El archivo está dañado o es demasiado grande.");
    }
  } else {
    throw new Error("El archivo usa una compresión no compatible.");
  }
  return raw.toString("utf8").replace(/^\uFEFF/, "");
}

function decodeXml(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function docxToText(buf) {
  const entries = readZip(buf);
  const xml = zipText(entries, "word/document.xml");
  if (!xml) throw new Error("No encontré texto en el documento.");
  return decodeXml(
    xml
      .replace(/<w:tab[^>]*\/>/g, "\t")
      .replace(/<w:br[^>]*\/>/g, "\n")
      .replace(/<\/w:p>/g, "\n")
      .replace(/<w:numPr[^>]*>[\s\S]*?<\/w:numPr>/g, "")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function xlsxToText(buf) {
  const entries = readZip(buf);
  const shared = [...zipText(entries, "xl/sharedStrings.xml").matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) =>
    decodeXml(m[1]),
  );

  const sheetNames = Object.keys(entries)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .slice(0, 3);

  const blocks = [];
  for (const sheetName of sheetNames) {
    const xml = zipText(entries, sheetName);
    const rows = [];
    for (const rowMatch of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const cell of rowMatch[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
        const attrs = cell[1];
        const type = (attrs.match(/t="([^"]+)"/) || [])[1];
        let value = "";
        if (type === "inlineStr") {
          value = [...cell[2].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => decodeXml(m[1])).join("");
        } else {
          const raw = (cell[2].match(/<v>([\s\S]*?)<\/v>/) || [])[1] ?? "";
          value = type === "s" ? shared[Number(raw)] ?? "" : decodeXml(raw);
        }
        cells.push(value);
      }
      if (cells.some((value) => value !== "")) rows.push(cells.join("\t"));
    }
    const sheetLabel = sheetName.replace(/^xl\/worksheets\//, "").replace(/\.xml$/i, "");
    if (rows.length) blocks.push(`### ${sheetLabel}\n${rows.join("\n")}`);
  }
  if (!blocks.length) throw new Error("No encontré datos en la hoja de cálculo.");
  return blocks.join("\n\n");
}

const TEXT_LIMIT = 400_000;
const TEXT_EXTS = new Set([
  ".txt", ".md", ".csv", ".json", ".log", ".xml", ".yml", ".yaml", ".ini", ".js", ".mjs", ".cjs",
  ".ts", ".tsx", ".jsx", ".css", ".html", ".htm", ".py", ".java", ".cs", ".c", ".h", ".cpp", ".hpp",
  ".rs", ".go", ".php", ".rb", ".sql", ".sh", ".ps1", ".bat", ".cmd", ".toml", ".env",
]);

ipcMain.handle("files:extract", async (_event, { name, data } = {}) => {
  try {
    if (!data) return { ok: false, error: "No hay datos del archivo." };
    if (typeof data !== "string" || data.length > 60_000_000) {
      return { ok: false, error: "El archivo es demasiado grande para leerlo." };
    }
    const fileName = String(name || "archivo");
    const ext = path.extname(fileName).toLowerCase();
    const buf = Buffer.from(String(data), "base64");

    let text = "";
    if (ext === ".docx") text = docxToText(buf);
    else if (ext === ".xlsx") text = xlsxToText(buf);
    else if (TEXT_EXTS.has(ext)) text = buf.toString("utf8");
    else return { ok: false, error: `No sé leer ${ext || "este tipo"}.` };

    const cut = text.length > TEXT_LIMIT;
    return {
      ok: true,
      text: cut ? text.slice(0, TEXT_LIMIT) : text,
      truncated: cut,
      chars: text.length,
    };
  } catch (error) {
    logLine("archivos", `extraer ${name || "?"}: ${error?.message}`);
    return { ok: false, error: error?.message || "No se pudo leer el archivo." };
  }
});

ipcMain.handle("files:save", async (event, { name, content, filters } = {}) => {
  try {
    const owner = BrowserWindow.fromWebContents(event.sender);
    const options = {
      title: "Guardar archivo",
      defaultPath: path.join(app.getPath("documents"), String(name || "zoraq.txt")),
      filters: Array.isArray(filters) ? filters : [{ name: "Texto", extensions: ["txt"] }],
    };
    const result = owner ? await dialog.showSaveDialog(owner, options) : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) return { ok: false, cancelled: true };
    await fs.promises.writeFile(result.filePath, String(content ?? ""), "utf8");
    return { ok: true, path: result.filePath };
  } catch (error) {
    logLine("archivos", `guardar: ${error?.message}`);
    return { ok: false, error: error?.message || "No se pudo guardar." };
  }
});

/* ---------------- Atajo global ---------------- */

function toggleFromShortcut() {
  if (widget) {
    placeWidget();
    widget.showInactive();
  }
  if (chat) closeChatSmooth();
  else openChat(undefined);
}

function registerShortcut(accelerator) {
  const value = String(accelerator || "").trim();
  if (shortcutValue) {
    try {
      globalShortcut.unregister(shortcutValue);
    } catch {
      /* ya no estaba */
    }
    shortcutValue = "";
  }
  if (!value) return { ok: true, accelerator: "" };
  try {
    const ok = globalShortcut.register(value, toggleFromShortcut);
    if (!ok) return { ok: false, error: "Windows no permite ese atajo. Prueba otro." };
    shortcutValue = value;
    return { ok: true, accelerator: value };
  } catch (error) {
    return { ok: false, error: error?.message || "Atajo no válido." };
  }
}

ipcMain.handle("shortcut:set", (_event, accelerator) => registerShortcut(accelerator));

/* ---------------- Texto seleccionado (atajo global) ---------------- */

const TEXT_SHORTCUT_DEFAULT = "CommandOrControl+Shift+E";

/**
 * Copia con Ctrl+C la selección de la ventana activa.
 * Después devuelve el portapapeles a lo que tenía antes, si es posible.
 */
let capturingText = false;

async function captureSelectedText() {
  if (process.platform !== "win32") return "";
  // Si se pulsa el atajo dos veces seguidas, la segunda espera a que acabe la primera.
  if (capturingText) return "";
  capturingText = true;
  try {
    let previous = "";
    try {
      previous = String((await clipboard.readText()) ?? "");
    } catch {
      /* portapapeles vacío */
    }

    const sent = await new Promise((resolve) => {
      const child = spawn(
        "powershell.exe",
        ["-NoProfile", "-Command", "(New-Object -ComObject WScript.Shell).SendKeys('^c')"],
        { windowsHide: true },
      );
      child.on("error", () => resolve(false));
      child.on("close", () => resolve(true));
    });
    if (!sent) return "";

    await new Promise((done) => setTimeout(done, 300));

    let selected = "";
    try {
      selected = String((await clipboard.readText()) ?? "").trim();
    } catch {
      /* la ventana no tenía texto */
    }

    if (previous && selected && previous !== selected) {
      try {
        await clipboard.writeText(previous);
      } catch (error) {
        logLine("atajo", `no se pudo restaurar el portapapeles: ${error?.message || "error"}`);
      }
    }
    return selected;
  } finally {
    capturingText = false;
  }
}

async function openChatWithSelection() {
  try {
    const text = await captureSelectedText();
    if (!text) logLine("atajo", "no hay texto seleccionado");
    openChat({ type: "text", text });
  } catch (error) {
    logLine("atajo", `texto seleccionado: ${error?.message || error}`);
  }
}

function registerTextShortcut(accelerator) {
  const value = String(accelerator || "").trim();
  if (textShortcutValue) {
    try {
      globalShortcut.unregister(textShortcutValue);
    } catch {
      /* ya no estaba */
    }
    textShortcutValue = "";
  }
  if (!value) return { ok: true, accelerator: "" };
  try {
    const ok = globalShortcut.register(value, openChatWithSelection);
    if (!ok) return { ok: false, error: "Windows no permite ese atajo. Prueba otro." };
    textShortcutValue = value;
    return { ok: true, accelerator: value };
  } catch (error) {
    return { ok: false, error: error?.message || "Atajo no válido." };
  }
}

ipcMain.handle("shortcut:text:set", (_event, accelerator) => registerTextShortcut(accelerator));

ipcMain.handle("text:capture", async () => {
  try {
    const text = await captureSelectedText();
    return { ok: true, text };
  } catch (error) {
    logLine("atajo", `texto seleccionado: ${error?.message || error}`);
    return { ok: false, error: "No se pudo leer el texto seleccionado.", text: "" };
  }
});

/* ---------------- Inicio con Windows y dock ---------------- */

const LOGIN_FILE = () => path.join(app.getPath("userData"), "windows-start.json");

/** En la versión portable, el .exe real es el que abre la persona. */
function executablePath() {
  const portable = process.env.PORTABLE_EXECUTABLE_FILE;
  return portable || process.execPath;
}

/** Una ruta temporal desaparece al reiniciar: no vale para el arranque. */
function isTempPath(value) {
  const text = String(value || "").toLowerCase().replace(/\//g, "\\");
  return text.includes("\\temp\\") || text.includes("\\tmp\\");
}

function readLoginInfo() {
  try {
    const info = JSON.parse(fs.readFileSync(LOGIN_FILE(), "utf8"));
    return info && typeof info === "object" ? info : {};
  } catch {
    return {};
  }
}

function writeLoginInfo(info) {
  try {
    fs.mkdirSync(path.dirname(LOGIN_FILE()), { recursive: true });
    fs.writeFileSync(LOGIN_FILE(), JSON.stringify(info, null, 2), "utf8");
  } catch (error) {
    logLine("app", `no se pudo guardar la ruta de inicio: ${error?.message || "error"}`);
  }
}

ipcMain.handle("app:login-item:get", () => {
  try {
    if (process.platform !== "win32") return { ok: true, enabled: false };
    const exe = executablePath();
    const enabled = Boolean(app.getLoginItemSettings({ path: exe }).openAtLogin);
    const saved = readLoginInfo();
    return {
      ok: true,
      enabled,
      path: exe,
      temp: isTempPath(exe),
      // Aviso: el ejecutable se movió de la carpeta que se registró.
      moved: Boolean(enabled && saved.path && saved.path !== exe),
      savedPath: saved.path || "",
    };
  } catch (error) {
    logLine("app", `leer inicio con Windows: ${error?.message || "error"}`);
    return { ok: false, error: error?.message || "No se pudo leer el ajuste." };
  }
});

ipcMain.handle("onboarding:complete", (_event, data = {}) => {
  try {
    fs.mkdirSync(path.dirname(ONBOARDING_FILE()), { recursive: true });
    fs.writeFileSync(
      ONBOARDING_FILE(),
      JSON.stringify({ completed: true, skipped: Boolean(data?.skipped), at: Date.now() }, null, 2),
      "utf8",
    );
    return { ok: true };
  } catch (error) {
    logLine("onboarding", error?.message || "error");
    return { ok: false };
  }
});

ipcMain.handle("app:login-item:set", (_event, enabled) => {
  try {
    if (process.platform !== "win32") return { ok: false, error: "Solo en Windows." };
    const want = Boolean(enabled);
    const exe = executablePath();

    if (want && isTempPath(exe)) {
      logLine("app", `inicio con Windows bloqueado: ruta temporal ${exe}`);
      return {
        ok: false,
        temp: true,
        path: exe,
        error:
          "Zoraq se está ejecutando desde una carpeta temporal, que Windows borra al reiniciar. " +
          "Mueve Zoraq.exe a una carpeta fija (por ejemplo Documentos o Escritorio) y vuelve a activar el inicio.",
      };
    }

    app.setLoginItemSettings({ openAtLogin: want, path: exe });
    const active = Boolean(app.getLoginItemSettings({ path: exe }).openAtLogin);
    if (want && !active) {
      logLine("app", `inicio con Windows no se guardó: ${exe}`);
      return { ok: false, path: exe, error: "Windows no guardó el inicio automático. Prueba otra vez o registra el .exe a mano." };
    }

    writeLoginInfo({ path: exe, enabled: active, at: Date.now() });
    logLine("app", `inicio con Windows: ${active ? "sí" : "no"} (${exe})`);
    return { ok: true, enabled: active, path: exe, temp: false, moved: false };
  } catch (error) {
    logLine("app", `inicio con Windows: ${error?.message || "error"}`);
    return { ok: false, error: error?.message || "No se pudo cambiar el ajuste." };
  }
});

ipcMain.on("dock:autohide", (_event, enabled) => {
  dockAutoHide = Boolean(enabled);
  if (dockAutoHide) {
    scheduleDockHide();
    watchDockHover();
  } else {
    cancelDockHide();
    stopDockHover();
    if (widget && !widget.isVisible()) widget.showInactive();
  }
});

/* ---------------- Ventana: comandos ---------------- */

ipcMain.on("window:open-chat", (_event, action) => {
  // El dock puede enviar un texto ("voice") o un objeto ({type:"live"} o {type:"voice"}).
  openChat(action && (typeof action === "string" || typeof action === "object") ? action : undefined);
});

ipcMain.on("window:front", () => {
  if (!chat || chat.isDestroyed()) return;
  if (chat.isMinimized()) chat.restore();
  chat.show();
  chat.focus();
});

ipcMain.on("window:close-chat", () => {
  closeChatSmooth();
});

// El botón Chat abre y cierra el panel: pulsar dos veces lo oculta.
ipcMain.on("window:toggle-chat", () => {
  if (chat) {
    closeChatSmooth();
    return;
  }
  openChat(undefined);
});

ipcMain.on("window:quit", () => {
  stopSpeech();
  app.quit();
});

ipcMain.on("app:open-external", (_event, url) => {
  if (/^https?:/i.test(String(url))) shell.openExternal(String(url));
});

/* ---------------- Arranque ---------------- */

// Linux necesita un compositor con visuales transparentes. No hay ningún
// interruptor de GPU que rompa la transparencia en Windows.
if (process.platform === "linux") app.commandLine.appendSwitch("enable-transparent-visuals");

const single = app.requestSingleInstanceLock();
if (!single) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (widget && !widget.isVisible()) showDock();
    openChat();
  });

  app.whenReady()
    .then(() => {
      allowPermissions();
      loadAppearance();
      createWidget();
      // En el primer arranque se abre el chat para mostrar el asistente inicial.
      if (!onboardingCompleted()) openChat();
      pruneVoiceTemp();
      scheduleAllReminders();
      registerShortcut("CommandOrControl+Shift+Space");
      registerTextShortcut(TEXT_SHORTCUT_DEFAULT);
      logLine("app", "inicio");

      // Si cambia la pantalla o la resolución, el widget vuelve al centro de arriba.
      screen.on("display-metrics-changed", () => placeWidget());
    })
    .catch((error) => {
      logLine("app", `no se pudo iniciar: ${error?.stack || error?.message || error}`);
      dialog.showErrorBox("Zoraq", "No se pudo iniciar la aplicación. Revisa el registro en %APPDATA%\\Zoraq\\logs.");
      app.quit();
    });

  app.on("will-quit", () => {
    stopDockHover();
    if (dockHideTimer) clearTimeout(dockHideTimer);
    dockHideTimer = null;
    for (const timer of reminderTimers.values()) clearTimeout(timer);
    reminderTimers.clear();
    stopSpeech();
    assistant.stop();
    google.stop();
    globalShortcut.unregisterAll();
  });

  app.on("window-all-closed", () => {
    stopSpeech();
    app.quit();
  });
}

process.on("unhandledRejection", (reason) => {
  logLine("error", reason?.stack || reason?.message || reason);
});
process.on("uncaughtException", (error) => {
  logLine("error", error?.stack || error?.message || error);
});
