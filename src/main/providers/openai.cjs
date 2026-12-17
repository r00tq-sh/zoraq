/**
 * Adaptador para ChatGPT (OpenAI) y para cualquier API compatible con OpenAI.
 * Usa /chat/completions con streaming SSE, /models y /audio/transcriptions.
 */

const {
  ProviderError,
  cleanKey,
  cleanEndpoint,
  abortError,
  clampTemperature,
  readError,
  plainTextOf,
} = require("./common.cjs");

const DEFAULT_BASE = "https://api.openai.com/v1";
const OLLAMA_BASE = "http://127.0.0.1:11434";

function resolveBase(endpoint, provider) {
  const value = cleanEndpoint(endpoint);
  if (provider === "ollama") {
    const base = (value || OLLAMA_BASE).replace(/\/+$/, "");
    return /\/v1$/i.test(base) ? base : `${base}/v1`;
  }
  if (value) return value;
  if (provider === "custom") throw new ProviderError("Falta la URL base del proveedor personalizado.", 400);
  return DEFAULT_BASE;
}

function ollamaRoot(endpoint) {
  const base = resolveBase(endpoint, "ollama");
  return base.replace(/\/v1$/i, "");
}

function toMessages(system, messages) {
  const list = [];
  const instructions = typeof system === "string" ? system.trim() : "";
  if (instructions) list.push({ role: "system", content: instructions });

  for (const message of messages ?? []) {
    const role = message?.role === "assistant" ? "assistant" : "user";
    const files = Array.isArray(message?.attachments) ? message.attachments : [];
    const images = files.filter(
      (file) => file?.kind === "image" && file?.data && String(file?.mimeType || "").startsWith("image/"),
    );

    if (role === "user" && images.length) {
      const parts = [];
      const text = plainTextOf(message);
      if (text) parts.push({ type: "text", text });
      for (const file of images) {
        parts.push({
          type: "image_url",
          image_url: { url: `data:${file.mimeType};base64,${file.data}` },
        });
      }
      list.push({ role, content: parts });
    } else {
      list.push({ role, content: plainTextOf(message) });
    }
  }
  return list;
}

function mapFinish(reason) {
  if (!reason) return "";
  if (reason === "length") return "MAX_TOKENS";
  if (reason === "stop") return "STOP";
  return String(reason).toUpperCase();
}

function contentText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  let out = "";
  for (const part of content) {
    if (typeof part === "string") out += part;
    else if (typeof part?.text === "string") out += part.text;
  }
  return out;
}

/**
 * Envía el chat y llama a handlers.onText(trozo) y handlers.onFinish(motivo).
 * Lanza error si la API falla o si se cancela con signal.
 */
async function chatStream(options, handlers = {}) {
  const isOllama = options.provider === "ollama";
  const key = cleanKey(options.apiKey);
  if (!key && !isOllama) {
    throw new ProviderError(
      options.provider === "custom"
        ? "Falta la clave de API del proveedor personalizado."
        : "Falta la clave de API de ChatGPT (OpenAI).",
      400,
    );
  }
  if (!options.model) throw new ProviderError("Falta el modelo para este proveedor.", 400);

  const base = resolveBase(options.endpoint, options.provider);
  const body = {
    model: options.model,
    messages: toMessages(options.system, options.messages),
    temperature: clampTemperature(options.temperature, 0, 2, 0.8),
    stream: true,
  };

  let response;
  try {
    const headers = { "content-type": "application/json" };
    if (key) headers.Authorization = `Bearer ${key}`;
    response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: options.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || options.signal?.aborted) throw abortError();
    if (isOllama) {
      throw new ProviderError(
        `No se pudo conectar con Ollama en ${base}. Comprueba que Ollama esté abierto y que la URL sea correcta.`,
        502,
      );
    }
    throw new ProviderError(`No se pudo conectar con el proveedor: ${error.message}`, 502);
  }

  if (!response.ok || !response.body) throw await readError(response);

  const contentType = String(response.headers.get("content-type") || "");

  // Algunos proveedores compatibles responden JSON normal aunque se pida stream.
  if (contentType.includes("application/json")) {
    const data = await response.json().catch(() => null);
    const choice = data?.choices?.[0];
    const text = contentText(choice?.message?.content);
    if (text) handlers.onText?.(text);
    const finish = mapFinish(choice?.finish_reason);
    if (finish) handlers.onFinish?.(finish);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  const handleLine = (rawLine) => {
    const line = String(rawLine).trim();
    if (!line.startsWith("data:")) return false;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return data === "[DONE]";

    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return false;
    }
    if (parsed?.error) {
      const message = parsed.error.message || (typeof parsed.error === "string" ? parsed.error : "Error de la IA");
      throw new ProviderError(message, 502);
    }
    const choice = parsed?.choices?.[0];
    const text = contentText(choice?.delta?.content);
    if (text) handlers.onText?.(text);
    if (choice?.finish_reason) {
      finished = true;
      handlers.onFinish?.(mapFinish(choice.finish_reason));
    }
    return false;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).replace(/\r$/, "");
        buffer = buffer.slice(newline + 1);
        if (handleLine(line)) {
          try {
            await reader.cancel();
          } catch {
            /* ya cerrado */
          }
          return;
        }
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) handleLine(buffer);
    if (!finished) handlers.onFinish?.("STOP");
  } catch (error) {
    if (error?.name === "AbortError" || options.signal?.aborted) throw abortError();
    throw error;
  }
}

async function listOllamaModels(endpoint) {
  const root = ollamaRoot(endpoint);
  let response;
  try {
    response = await fetch(`${root}/api/tags`);
  } catch {
    throw new ProviderError(
      `No se pudo conectar con Ollama en ${root}. Comprueba que Ollama esté abierto (ollama serve).`,
      502,
    );
  }
  if (!response.ok) throw new ProviderError(`Ollama respondió ${response.status}.`, 502);
  const data = await response.json().catch(() => null);
  const raw = Array.isArray(data?.models) ? data.models : [];
  const list = raw
    .map((item) => {
      const id = String(item?.name ?? item?.model ?? "").trim();
      return { id, name: id };
    })
    .filter((item) => item.id)
    .filter((item) => !/embed|nomic-bert/i.test(item.id));
  if (!list.length) {
    throw new ProviderError("Ollama no tiene modelos instalados. Descarga uno con: ollama pull llama3.2", 404);
  }
  return list;
}

async function listModels(apiKey, endpoint, provider = "openai") {
  if (provider === "ollama") return listOllamaModels(endpoint);
  const key = cleanKey(apiKey);
  if (!key) throw new ProviderError("Falta la clave de API.", 400);
  const custom = provider === "custom";
  const base = resolveBase(endpoint, provider);

  let response;
  try {
    response = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${key}` } });
  } catch (error) {
    throw new ProviderError(`No se pudo conectar con el proveedor: ${error.message}`, 502);
  }
  if (!response.ok) throw await readError(response);

  const data = await response.json().catch(() => null);
  const raw = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
  const list = raw
    .map((item) => {
      const id = String(item?.id ?? item?.name ?? "").replace(/^models\//, "");
      return { id, name: String(item?.name ?? id) };
    })
    .filter((item) => item.id)
    .filter((item) => custom || !/embedding|tts|whisper|transcribe|dall-e|moderation|realtime|audio|image|sora/i.test(item.id));
  if (!list.length) throw new ProviderError("La lista de modelos vino vacía.", 502);
  return list;
}

async function transcribeAudio({ apiKey, model, data, mimeType = "audio/wav", endpoint, signal, provider = "openai" }) {
  if (provider === "ollama") {
    throw new ProviderError("Ollama no transcribe audio. Cambia a Gemini o ChatGPT para dictar.", 501);
  }
  const key = cleanKey(apiKey);
  if (!key) throw new ProviderError("Falta la clave de API.", 400);
  if (!data) throw new ProviderError("No hay audio para transcribir.", 400);
  const custom = provider === "custom";
  const base = resolveBase(endpoint, provider);

  const requested = String(model || "");
  const audioModel = /whisper|transcribe/i.test(requested) ? requested : "whisper-1";
  const form = new FormData();
  form.append("file", new Blob([Buffer.from(String(data), "base64")], { type: mimeType }), "audio.wav");
  form.append("model", audioModel);
  form.append("response_format", "json");

  let response;
  try {
    response = await fetch(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw abortError();
    throw new ProviderError(`No se pudo conectar con el proveedor: ${error.message}`, 502);
  }
  if (!response.ok) throw await readError(response);
  const result = await response.json().catch(() => null);
  return String(result?.text ?? "").trim();
}

async function synthesizeSpeech() {
  throw new ProviderError("Este proveedor no tiene voz neuronal propia.", 501);
}

module.exports = {
  ChatError: ProviderError,
  chatStream,
  listModels,
  transcribeAudio,
  synthesizeSpeech,
  supportsTTS: false,
  supportsTranscription: true,
};
