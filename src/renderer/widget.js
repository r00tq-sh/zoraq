const bridge = window.asistenteDesktop;

const voiceButton = document.getElementById("zoraq-dock-mic");
const quickButton = document.getElementById("zoraq-dock-quick");
const chatButton = document.getElementById("zoraq-dock-chat");
const settingsButton = document.getElementById("zoraq-dock-settings");
const liveButton = document.getElementById("zoraq-dock-live");
const statusLabel = document.getElementById("zoraq-dock-status");
const ledLabel = document.getElementById("zoraq-dock-led");
const dockIconImg = document.getElementById("zoraq-dock-icon");
const dockLogoSvg = document.querySelector(".zoraq-logo-box svg");

/* ---------------- Apariencia (tema e icono de la app) ---------------- */

// Solo colores. Una sombra o un radio guardado por una versión antigua no debe
// poder pintar un halo alrededor de la ventana transparente.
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

function applyWidgetAppearance(data) {
  if (!data) return;
  if (data.vars && typeof data.vars === "object") {
    for (const [name, value] of Object.entries(data.vars)) {
      if (!APPEARANCE_VAR_KEYS.has(name) || typeof value !== "string") continue;
      document.documentElement.style.setProperty(name, value);
    }
  }
  const icon = typeof data.iconDataUrl === "string" && data.iconDataUrl.startsWith("data:image/") ? data.iconDataUrl : "";
  if (dockIconImg) {
    if (icon) {
      dockIconImg.src = icon;
      dockIconImg.hidden = false;
      if (dockLogoSvg) dockLogoSvg.style.display = "none";
    } else {
      dockIconImg.hidden = true;
      dockIconImg.removeAttribute("src");
      if (dockLogoSvg) dockLogoSvg.style.display = "";
    }
  }
  document.documentElement.dataset.theme = data.theme === "light" ? "light" : "dark";
}

bridge?.onAppearance?.(applyWidgetAppearance);
if (bridge?.appearanceGet) {
  bridge
    .appearanceGet()
    .then(applyWidgetAppearance)
    .catch(() => {});
}

voiceButton?.addEventListener("click", () => bridge?.openChat({ type: "voice" }));
// El botón de chispa abre las acciones rápidas en el chat.
quickButton?.addEventListener("click", () => bridge?.openChat("quick"));
settingsButton?.addEventListener("click", () => bridge?.openChat({ type: "settings" }));
liveButton?.addEventListener("click", () => bridge?.openChat({ type: "live" }));
// El botón Chat abre el panel. Si ya está abierto, lo oculta.
chatButton?.addEventListener("click", () => {
  bridge?.toggleChat();
  chatButton.setAttribute("aria-expanded", chatButton.getAttribute("aria-expanded") === "true" ? "false" : "true");
});

/* ---------------- Dos palmadas ---------------- */

const CLAP_KEY = "zoraq.claps";
const CLAP_SENSE_KEY = "zoraq.clapSensitivity";

// La sensibilidad se elige en Ajustes y la comparten las dos ventanas.
// peak: volumen mínimo del pico.
// bg: veces que el pico debe superar al ruido de fondo de la habitación.
// crest: pico dividido entre la energía de la ventana (los tonos no pasan).
// maxCrest / body: cuánto dura el sonido; un clic de teclado o un chasquido duran demasiado poco.
// body: muestras del bloque que superan el 15 % del pico (~2 ms en «media»).
// flat: parecido a ruido blanco entre 300 Hz y 8 kHz (una voz o una canción no pasan).
// drop: cuánto tiene que bajar el sonido justo después del pico.
// quiet: cuánto silencio tiene que haber justo antes.
// match: parecido de volumen entre la primera y la segunda palmada.
const CLAP_PROFILES = {
  alta: { peak: 0.16, bg: 5.5, crest: 2.4, maxCrest: 13, body: 60, flat: 0.12, drop: 0.48, quiet: 0.45, match: [0.35, 2.6] },
  media: { peak: 0.3, bg: 7.5, crest: 2.6, maxCrest: 11.5, body: 80, flat: 0.16, drop: 0.4, quiet: 0.35, match: [0.4, 2.4] },
  baja: { peak: 0.38, bg: 10, crest: 2.8, maxCrest: 10.5, body: 90, flat: 0.22, drop: 0.35, quiet: 0.3, match: [0.45, 2.1] },
};

const CLAP_MIN_GAP = 180; // las dos palmadas no pueden ir pegadas
const CLAP_MAX_GAP = 700; // ni muy separadas: parece otra cosa
const TRIGGER_COOLDOWN = 3500;
const CLAP_FRAME = 1024; // muestras por bloque (~21 ms a 48 kHz)
const CLAP_WARMUP = 12; // bloques (~250 ms) para medir el ruido de fondo antes de escuchar
const CLAP_CONFIRM = 2; // bloques seguidos en calma para confirmar que el pico bajó (~42 ms)
const CLAP_CONFIRM_MAX = 6; // si el sonido sigue fuerte más de ~130 ms, era un ruido largo
const CLAP_HISTORY = 4; // bloques guardados antes del pico (se revisan los 3 más antiguos)

let clapStream = null;
let clapCtx = null;
let clapProcessor = null;
let clapWarmup = [];
let clapBg = 0;
let clapHistory = [];
let clapPending = null;
let firstClap = null;
let lastTriggerAt = -TRIGGER_COOLDOWN;
let clapsReady = false;
let speakingNow = false;
let clapsEnabledCache = true;
let clapProfileCache = CLAP_PROFILES.media;

/** Guarda los ajustes de palmadas en memoria: el audio no lee localStorage en cada bloque. */
function refreshClapPrefs() {
  try {
    clapsEnabledCache = (localStorage.getItem(CLAP_KEY) ?? "on") !== "off";
    clapProfileCache = CLAP_PROFILES[localStorage.getItem(CLAP_SENSE_KEY) || "media"] ?? CLAP_PROFILES.media;
  } catch {
    clapsEnabledCache = true;
    clapProfileCache = CLAP_PROFILES.media;
  }
}

function clapsEnabled() {
  return clapsEnabledCache;
}

function setStatus(text) {
  if (statusLabel) statusLabel.textContent = text;
  if (ledLabel) ledLabel.classList.toggle("is-live", text !== "Listo");
}

function clapProfile() {
  return clapProfileCache;
}

// El estado de la voz llega por evento: el dock no pregunta cada medio segundo.
bridge?.onTtsState?.((speaking) => {
  speakingNow = Boolean(speaking);
});
bridge
  ?.isSpeaking?.()
  .then((result) => {
    speakingNow = Boolean(result?.speaking);
  })
  .catch(() => {});

let statusToken = 0;
function setTemporaryStatus(text, ms) {
  const token = ++statusToken;
  setStatus(text);
  setTimeout(() => {
    if (token === statusToken) setStatus("Listo");
  }, ms);
}

function stopClapWatch() {
  if (clapProcessor) {
    clapProcessor.onaudioprocess = null;
    try {
      clapProcessor.disconnect();
    } catch {
      /* ya desconectado */
    }
  }
  clapProcessor = null;
  if (clapCtx) {
    try {
      clapCtx.close();
    } catch {
      /* ya cerrado */
    }
  }
  clapCtx = null;
  clapStream?.getTracks().forEach((track) => track.stop());
  clapStream = null;
  clapsReady = false;
  clapWarmup = [];
  clapBg = 0;
  clapHistory = [];
  clapPending = null;
  firstClap = null;
}

let clapStarting = false;

async function startClapWatch() {
  if (clapStream || clapStarting || !clapsEnabled() || !navigator.mediaDevices?.getUserMedia) return;

  clapStarting = true;
  let stream = null;
  try {
    // Sin ganancia automática ni supresión de ruido: los umbrales se quedan estables.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
    });
  } catch {
    stream = null;
  }
  clapStarting = false;
  if (!stream) return;

  // Si se apagaron las palmadas mientras se abría el micro, se suelta sin dejar el micro abierto.
  if (!clapsEnabled() || clapStream) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  clapStream = stream;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    stopClapWatch();
    return;
  }

  try {
    clapCtx = new AudioCtx();
    if (clapCtx.state === "suspended") clapCtx.resume?.().catch(() => {});
  } catch {
    clapCtx = null;
    stopClapWatch();
    return;
  }

  let analyser;
  let spectrum;
  let flatFrom;
  let flatTo;
  let bins;
  let processor;
  try {
    const source = clapCtx.createMediaStreamSource(clapStream);
    analyser = clapCtx.createAnalyser();
    analyser.fftSize = CLAP_FRAME;
    analyser.smoothingTimeConstant = 0; // sin memoria: interesa el instante
    source.connect(analyser);

    spectrum = new Float32Array(analyser.frequencyBinCount);
    const binHz = clapCtx.sampleRate / analyser.fftSize;
    flatFrom = Math.max(1, Math.ceil(300 / binHz));
    flatTo = Math.min(analyser.frequencyBinCount - 1, Math.floor(8000 / binHz));
    bins = flatTo - flatFrom + 1;

    // El audio llega por bloques seguidos, sin huecos de temporizador: así no se escapa ninguna palmada.
    processor = clapCtx.createScriptProcessor(CLAP_FRAME, 1, 1);
    clapProcessor = processor;
    source.connect(processor);
    processor.connect(clapCtx.destination);
  } catch {
    stopClapWatch();
    return;
  }
  clapWarmup = [];
  clapBg = 0;
  clapHistory = [];
  clapPending = null;
  firstClap = null;
  clapsReady = true;

  processor.onaudioprocess = (event) => {
    const wave = event.inputBuffer.getChannelData(0);
    // El nodo tiene que estar conectado a la salida, pero el micro no debe sonar por el altavoz.
    event.outputBuffer.getChannelData(0).fill(0);

    let peak = 0;
    let sum = 0;
    for (let i = 0; i < wave.length; i++) {
      const value = wave[i];
      const abs = Math.abs(value);
      if (abs > peak) peak = abs;
      sum += value * value;
    }
    const rms = Math.sqrt(sum / wave.length);
    const now = performance.now();

    // 1. Ruido de fondo: mediana al arrancar y luego una media lenta.
    //    Así un ruido continuo (tele, música, ventilador) sube el suelo y deja de contar.
    if (clapWarmup) {
      clapWarmup.push(rms);
      if (clapWarmup.length >= CLAP_WARMUP) {
        const sorted = clapWarmup.slice().sort((a, b) => a - b);
        clapBg = Math.max(0.0005, sorted[Math.floor(sorted.length / 2)]);
        clapWarmup = null;
      }
    } else if (rms < clapBg) {
      clapBg = Math.max(0.0005, clapBg + (rms - clapBg) * 0.02);
    } else if (rms < clapBg * 2.5) {
      clapBg = clapBg + (rms - clapBg) * 0.08;
    } else {
      clapBg = clapBg + (rms - clapBg) * 0.012;
    }

    const history = clapHistory;

    // Mientras Zoraq habla, sus altavoces no cuentan como palmadas.
    if (speakingNow) {
      clapPending = null;
      if (firstClap) {
        firstClap = null;
        setStatus("Listo");
      }
    } else if (!clapWarmup) {
      const profile = clapProfile();

      if (clapPending) {
        // Esperando que el pico baje: si sigue fuerte mucho tiempo, era un ruido largo.
        clapPending.seen += 1;
        const pendingProfile = clapPending.profile;
        const quietNow = peak < clapPending.peak * pendingProfile.drop;
        if (quietNow) {
          clapPending.quietLeft -= 1;
          if (clapPending.quietLeft <= 0) {
            const candidate = clapPending;
            clapPending = null;
            registerClap(candidate.at, candidate.peak, candidate.profile, now);
          }
        } else {
          // La misma palmada puede caer entre dos bloques y salir en el siguiente.
          if (clapPending.seen <= 2 && peak > clapPending.peak) {
            clapPending.peak = peak;
            clapPending.at = now;
          }
          clapPending.quietLeft = CLAP_CONFIRM;
        }
        if (clapPending && clapPending.seen >= CLAP_CONFIRM_MAX) {
          clapPending = null; // seguía fuerte: era un ruido largo
        }
      } else if (
        now - lastTriggerAt >= TRIGGER_COOLDOWN &&
        peak >= profile.peak &&
        peak >= clapBg * profile.bg
      ) {
        const crest = rms > 0 ? peak / rms : 0;
        // Una palmada dura varios milisegundos; un clic de teclado casi no deja muestras por encima del 15 %.
        let body = 0;
        const bodyLimit = peak * 0.15;
        for (let i = 0; i < wave.length; i++) {
          if (Math.abs(wave[i]) > bodyLimit) body += 1;
        }
        // Silencio justo antes: bloques por debajo del pico (y cerca del ruido de fondo).
        const quietLimit = Math.max(peak * profile.quiet * 0.35, clapBg * 1.8);
        // Se ignora el bloque inmediatamente anterior: puede ser el comienzo de esta misma palmada.
        const quietBefore =
          history.length >= CLAP_HISTORY && history.slice(0, -1).every((frame) => frame.rms < quietLimit);

        let flatness = 0;
        if (crest >= profile.crest && crest <= profile.maxCrest && body >= profile.body && quietBefore) {
          // Parecido a ruido blanco: una palmada es ancha; una voz o un tono, no.
          analyser.getFloatFrequencyData(spectrum);
          let logSum = 0;
          let linSum = 0;
          for (let i = flatFrom; i <= flatTo; i++) {
            const power = Math.max(1e-12, Math.exp(spectrum[i] * 0.23025850929940458));
            logSum += Math.log(power);
            linSum += power;
          }
          flatness = linSum > 0 ? Math.exp(logSum / bins) / (linSum / bins) : 0;
          if (flatness >= profile.flat) {
            clapPending = { at: now, peak, quietLeft: CLAP_CONFIRM, seen: 0, profile };
          }
        }
      }
    }

    history.push({ peak, rms });
    if (history.length > CLAP_HISTORY) history.shift();
  };
}

function armFirstClap(at, peak) {
  const mine = { at, peak };
  firstClap = mine;
  setTemporaryStatus("Una palmada…", CLAP_MAX_GAP + 150);
  setTimeout(() => {
    if (firstClap !== mine) return;
    firstClap = null;
  }, CLAP_MAX_GAP + 150);
}

function registerClap(at, peak, profile, now) {
  if (now - lastTriggerAt < TRIGGER_COOLDOWN) return;

  if (!firstClap) {
    armFirstClap(at, peak);
    return;
  }

  const gap = at - firstClap.at;
  // Dos picos pegados son un solo ruido: se ignora el segundo.
  if (gap < CLAP_MIN_GAP) return;

  const ratio = peak / firstClap.peak;
  const sameStrength = ratio >= profile.match[0] && ratio <= profile.match[1];

  if (gap <= CLAP_MAX_GAP && sameStrength) {
    firstClap = null;
    lastTriggerAt = now;
    triggerVoice();
    return;
  }

  // Otra palmada distinta o demasiado tarde: esta cuenta como primera.
  armFirstClap(at, peak);
}

function triggerVoice() {
  bridge?.openChat({ type: "voice" });
  setTemporaryStatus("Dictando en el chat", 4000);
}

// El ajuste del chat llega a esta ventana por el almacenamiento compartido.
window.addEventListener("storage", (event) => {
  if (event.key !== CLAP_KEY && event.key !== CLAP_SENSE_KEY) return;
  refreshClapPrefs();
  if (clapsEnabled()) startClapWatch();
  else stopClapWatch();
});

/* ---------------- Arrastrar archivos al dock ---------------- */

const dock = document.getElementById("freebuff-widget");
const DROP_MAX = 14 * 1024 * 1024; // máximo por archivo, igual que el chat

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

["dragenter", "dragover"].forEach((type) => {
  document.addEventListener(type, (event) => {
    if (!event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    dock?.classList.add("drop-active");
  });
});

document.addEventListener("dragleave", () => dock?.classList.remove("drop-active"));

document.addEventListener("drop", async (event) => {
  const files = Array.from(event.dataTransfer?.files ?? []);
  if (!files.length) return;
  event.preventDefault();
  dock?.classList.remove("drop-active");

  setStatus("Preparando archivos…");
  const payload = [];
  for (const file of files) {
    if (file.size > DROP_MAX) {
      setStatus(`${file.name}: demasiado grande`);
      return;
    }
    try {
      payload.push({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        data: toBase64(await file.arrayBuffer()),
      });
    } catch {
      setStatus(`No pude leer ${file.name}`);
      return;
    }
  }

  if (!payload.length) {
    setStatus("No pude leer los archivos");
    return;
  }

  bridge?.openChat({ type: "files", files: payload });
  setTemporaryStatus(payload.length === 1 ? "1 archivo al chat" : `${payload.length} archivos al chat`, 4000);
});

refreshClapPrefs();
setInterval(() => {
  refreshClapPrefs();
  if (clapsEnabled() && !clapsReady) startClapWatch();
  else if (!clapsEnabled() && clapsReady) stopClapWatch();
}, 8000);

setTimeout(startClapWatch, 1200);
