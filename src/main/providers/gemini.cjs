/**
 * Llamadas a la API de Gemini. Lo usan la app de escritorio y el servidor local.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

/** Base de la API: la de Google o un endpoint propio si se indica en Ajustes. */
function baseUrl(endpoint) {
  const custom = typeof endpoint === "string" ? endpoint.trim() : "";
  if (!custom) return API_BASE;
  return custom.replace(/\/+$/, "");
}

/** Limpia espacios que se cuelan al copiar y pegar la clave. */
function cleanKey(value) {
  return typeof value === "string" ? value.trim() : "";
}

/** Error con la misma forma que el de fetch al cancelar. */
function abortError() {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}

class ChatError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ChatError";
    this.status = status;
  }
}

/** Convierte los mensajes del navegador al formato de Gemini. */
function toContents(messages) {
  const contents = [];
  for (const msg of messages ?? []) {
    const parts = [];
    for (const file of msg?.attachments ?? []) {
      if (file?.data && file?.mimeType) {
        parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });
      }
    }
    const text = typeof msg?.text === "string" ? msg.text.trim() : "";
    if (text) parts.push({ text });
    if (parts.length === 0) continue;

    const role = msg.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts.push(...parts);
    else contents.push({ role, parts });
  }
  return contents;
}

function buildPayload({ system, temperature, messages, webSearch }) {
  const contents = toContents(messages);
  if (contents.length === 0) throw new ChatError("No hay nada que enviar.", 400);

  const value = Number(temperature);
  const payload = {
    contents,
    generationConfig: {
      temperature: Number.isFinite(value) ? Math.min(Math.max(value, 0), 2) : 0.8,
      maxOutputTokens: 8192,
    },
  };

  const instructions = typeof system === "string" ? system.trim() : "";
  if (instructions) payload.systemInstruction = { parts: [{ text: instructions }] };

  // Búsqueda en Google solo si la persona la activa para este mensaje.
  if (webSearch === true) payload.tools = [{ googleSearch: {} }];
  return payload;
}

function chatEndpoint(model, stream = true, endpoint = "") {
  const name = encodeURIComponent(model);
  return `${baseUrl(endpoint)}/models/${name}:${stream ? "streamGenerateContent?alt=sse" : "generateContent"}`;
}

function errorMessageOf(status, raw) {
  let message = `Error ${status}`;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) message = parsed.error.message;
  } catch {
    if (raw) message = String(raw).slice(0, 400);
  }
  return message;
}

async function streamChat({ apiKey, model, system, temperature, messages, webSearch, signal, endpoint = "" }) {
  const key = cleanKey(apiKey);
  if (!key) throw new ChatError("Falta la clave de API. Ábrela en Ajustes.", 400);
  if (!model) throw new ChatError("Falta el modelo.", 400);

  const payload = buildPayload({ system, temperature, messages, webSearch });

  let response;
  try {
    response = await fetch(chatEndpoint(model, true, endpoint), {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw abortError();
    throw new ChatError(`No se pudo conectar con la IA: ${error.message}`, 502);
  }

  if (!response.ok || !response.body) {
    const raw = await response.text().catch(() => "");
    throw new ChatError(errorMessageOf(response.status, raw), response.status || 502);
  }

  return response;
}

async function listModels(apiKey, endpoint = "") {
  const key = cleanKey(apiKey);
  if (!key) throw new ChatError("Falta la clave de API.", 400);

  let response;
  try {
    response = await fetch(`${baseUrl(endpoint)}/models?pageSize=200`, { headers: { "x-goog-api-key": key } });
  } catch (error) {
    throw new ChatError(`No se pudo conectar con la IA: ${error.message}`, 502);
  }

  if (!response.ok) {
    const raw = await response.text().catch(() => "");
    throw new ChatError(errorMessageOf(response.status, raw), response.status || 502);
  }

  const data = await response.json().catch(() => null);
  return (data?.models ?? [])
    .filter((m) => Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map((m) => ({
      id: String(m.name ?? "").replace(/^models\//, ""),
      name: String(m.displayName ?? m.name ?? ""),
    }))
    .filter((m) => /^gemini/i.test(m.id) && !/embedding|vision|aqa|tts|image|live/.test(m.id));
}

/** Pasa un audio a texto con Gemini. Entiende castellano, valenciano e inglés. */
async function transcribeAudio({ apiKey, model, data, mimeType = "audio/wav", language = "", signal, endpoint = "" }) {
  const key = cleanKey(apiKey);
  if (!key) throw new ChatError("Falta la clave de API.", 400);
  if (!data) throw new ChatError("No hay audio para transcribir.", 400);

  const hint = typeof language === "string" ? language.trim() : "";
  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data } },
          {
            text:
              "Transcribe este audio de forma literal, sin traducir. " +
              "La persona puede hablar en castellano, valencià (catalán) o inglés, y puede mezclar los tres en una misma frase: " +
              "detecta el idioma real de cada palabra y escríbela tal como se dice. " +
              (hint ? `Pista del ajuste de idioma: ${hint}. ` : "") +
              "Devuelve solo el texto dicho, sin comillas, sin comentarios y sin puntuación extra. " +
              "Si no hay habla (silencio, ruido, música o subtítulos), devuelve una cadena vacía.",
          },
        ],
      },
    ],
    generationConfig: { temperature: 0 },
  };

  let response;
  try {
    response = await fetch(chatEndpoint(model, false, endpoint), {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw abortError();
    throw new ChatError(`No se pudo conectar con la IA: ${error.message}`, 502);
  }

  if (!response.ok) {
    const raw = await response.text().catch(() => "");
    throw new ChatError(errorMessageOf(response.status, raw), response.status || 502);
  }

  const body = await response.json().catch(() => null);
  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  return parts.map((part) => (typeof part.text === "string" ? part.text : "")).join("").trim();
}

/* ---------------- Voz neuronal (Gemini TTS) ---------------- */

// Modelos de voz de Gemini: primero el más natural y luego el ligero (más rápido y con más cuota).
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];

// Voces predefinidas de Gemini TTS: nombre y carácter.
const TTS_VOICES = [
  { name: "Kore", label: "Kore · firme y clara" },
  { name: "Aoede", label: "Aoede · ligera y natural" },
  { name: "Sulafat", label: "Sulafat · cálida" },
  { name: "Achernar", label: "Achernar · dulce" },
  { name: "Leda", label: "Leda · juvenil" },
  { name: "Zephyr", label: "Zephyr · luminosa" },
  { name: "Callirrhoe", label: "Callirrhoe · relajada" },
  { name: "Autonoe", label: "Autonoe · luminosa" },
  { name: "Despina", label: "Despina · suave" },
  { name: "Vindemiatrix", label: "Vindemiatrix · delicada" },
  { name: "Sadachbia", label: "Sadachbia · viva" },
  { name: "Pulcherrima", label: "Pulcherrima · decidida" },
  { name: "Charon", label: "Charon · informativa" },
  { name: "Puck", label: "Puck · alegre" },
  { name: "Fenrir", label: "Fenrir · entusiasta" },
  { name: "Orus", label: "Orus · firme" },
  { name: "Iapetus", label: "Iapetus · clara" },
  { name: "Erinome", label: "Erinome · clara" },
  { name: "Algieba", label: "Algieba · suave" },
  { name: "Umbriel", label: "Umbriel · relajada" },
  { name: "Alnilam", label: "Alnilam · firme" },
  { name: "Schedar", label: "Schedar · uniforme" },
  { name: "Gacrux", label: "Gacrux · madura" },
  { name: "Achird", label: "Achird · amable" },
  { name: "Zubenelgenubi", label: "Zubenelgenubi · informal" },
  { name: "Laomedeia", label: "Laomedeia · alegre" },
  { name: "Rasalgethi", label: "Rasalgethi · informativa" },
  { name: "Algenib", label: "Algenib · áspera" },
  { name: "Enceladus", label: "Enceladus · aireada" },
  { name: "Sadaltager", label: "Sadaltager · experta" },
];

/** Corta un texto largo en trozos que quepan en una petición de voz. */
function splitForSpeech(text, max = 1600) {
  const value = String(text || "").trim();
  if (!value) return [];
  if (value.length <= max) return [value];

  const parts = [];
  let rest = value;
  while (rest.length > max) {
    let cut = -1;
    for (const mark of [". ", "! ", "? ", "… ", "; ", ", "]) {
      const index = rest.lastIndexOf(mark, max);
      if (index > cut) cut = index + 1;
    }
    if (cut < max * 0.4) cut = rest.lastIndexOf(" ", max);
    if (cut <= 0) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts.filter(Boolean);
}

/** Quita la cabecera de un WAV y deja solo el sonido PCM. */
function stripWavHeader(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) return buffer;
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") return buffer;

  // Recorre los bloques del WAV en vez de buscar «data» a ciegas.
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === "data") {
      const end = size > 0 && start + size <= buffer.length ? start + size : buffer.length;
      return buffer.subarray(start, end);
    }
    offset = start + size + (size % 2);
  }
  return buffer.subarray(44);
}

/** Construye un WAV mono de 24 kHz y 16 bits (el formato de Gemini TTS). */
function wavFromPcm(pcm) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(24000, 24);
  header.writeUInt32LE(24000 * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/** Pide a Gemini un trozo de voz y devuelve el audio. */
async function synthesizeChunk({ apiKey, text, voice, style, signal, endpoint = "" }) {
  const key = cleanKey(apiKey);
  let lastError = null;
  for (const model of TTS_MODELS) {
    const part = { text };
    if (style) part.speech_metadata = { style };
    const payload = {
      contents: [{ role: "user", parts: [part] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { voice } },
      },
    };

    let response;
    try {
      response = await fetch(`${baseUrl(endpoint)}/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(payload),
        signal,
      });
    } catch (error) {
      if (error?.name === "AbortError" || signal?.aborted) throw abortError();
      throw new ChatError(`No se pudo conectar con la voz: ${error.message}`, 502);
    }

    if (!response.ok) {
      const raw = await response.text().catch(() => "");
      lastError = new ChatError(errorMessageOf(response.status, raw), response.status || 502);
      // Modelo no disponible o sin cuota: prueba el siguiente antes de rendirse.
      if ([400, 404, 429].includes(response.status)) continue;
      throw lastError;
    }

    let body = null;
    try {
      body = await response.json();
    } catch (error) {
      if (error?.name === "AbortError" || signal?.aborted) throw abortError();
      body = null;
    }
    const parts = body?.candidates?.[0]?.content?.parts ?? [];
    const inline = parts.map((item) => item.inlineData || item.inline_data).find((item) => item?.data);
    if (!inline?.data) {
      lastError = new ChatError("La voz vino vacía.", 502);
      continue;
    }
    return {
      data: Buffer.from(inline.data, "base64"),
      mimeType: inline.mimeType || inline.mime_type || "audio/wav",
      model,
    };
  }
  throw lastError || new ChatError("No pude generar la voz.", 502);
}

/**
 * Convierte texto en voz natural con Gemini TTS.
 * Devuelve un WAV (24 kHz, mono, 16 bits) listo para reproducir.
 */
async function synthesizeSpeech({ apiKey, text, voice = "Kore", style = "", signal, endpoint = "" }) {
  const key = cleanKey(apiKey);
  if (!key) throw new ChatError("Falta la clave de API. Ábrela en Ajustes.", 400);
  const chunks = splitForSpeech(text);
  if (chunks.length === 0) throw new ChatError("No hay texto para leer.", 400);

  const pcm = [];
  let model = TTS_MODELS[0];
  for (const chunk of chunks) {
    if (signal?.aborted) throw abortError();
    const result = await synthesizeChunk({ apiKey: key, text: chunk, voice, style, signal, endpoint });
    model = result.model;
    pcm.push(stripWavHeader(result.data));
  }
  return { data: wavFromPcm(Buffer.concat(pcm)), mimeType: "audio/wav", model };
}

module.exports = {
  API_BASE,
  ChatError,
  toContents,
  buildPayload,
  chatEndpoint,
  streamChat,
  listModels,
  transcribeAudio,
  TTS_MODELS,
  TTS_VOICES,
  splitForSpeech,
  synthesizeSpeech,
};
