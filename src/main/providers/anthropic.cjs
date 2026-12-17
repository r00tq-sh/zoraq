/**
 * Adaptador para Claude (Anthropic). Usa /v1/messages con streaming SSE y /v1/models.
 * Claude no ofrece transcripción de audio ni voz neuronal en esta integración.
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

const DEFAULT_BASE = "https://api.anthropic.com/v1";
const API_VERSION = "2023-06-01";

function resolveBase(endpoint) {
  const value = cleanEndpoint(endpoint);
  return value || DEFAULT_BASE;
}

function toMessages(messages) {
  const list = [];
  for (const message of messages ?? []) {
    const role = message?.role === "assistant" ? "assistant" : "user";
    const files = Array.isArray(message?.attachments) ? message.attachments : [];
    const images = files.filter(
      (file) => file?.kind === "image" && file?.data && String(file?.mimeType || "").startsWith("image/"),
    );

    if (role === "user" && images.length) {
      const blocks = [];
      const text = plainTextOf(message);
      if (text) blocks.push({ type: "text", text });
      for (const file of images) {
        blocks.push({
          type: "image",
          source: { type: "base64", media_type: file.mimeType, data: file.data },
        });
      }
      list.push({ role, content: blocks });
    } else {
      const text = plainTextOf(message);
      if (!text) continue;
      list.push({ role, content: [{ type: "text", text }] });
    }
  }
  return list;
}

function mapStop(reason) {
  if (!reason) return "";
  if (reason === "max_tokens") return "MAX_TOKENS";
  if (reason === "end_turn" || reason === "stop_sequence") return "STOP";
  return String(reason).toUpperCase();
}

async function chatStream(options, handlers = {}) {
  const key = cleanKey(options.apiKey);
  if (!key) throw new ProviderError("Falta la clave de API de Claude (Anthropic).", 400);
  if (!options.model) throw new ProviderError("Falta el modelo de Claude.", 400);

  const base = resolveBase(options.endpoint);
  const messages = toMessages(options.messages);
  if (!messages.length) throw new ProviderError("No hay nada que enviar.", 400);

  const instructions = typeof options.system === "string" ? options.system.trim() : "";
  const body = {
    model: options.model,
    max_tokens: 8192,
    temperature: clampTemperature(options.temperature, 0, 1, 0.8),
    messages,
    stream: true,
  };
  if (instructions) body.system = instructions;

  let response;
  try {
    response = await fetch(`${base}/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": API_VERSION,
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || options.signal?.aborted) throw abortError();
    throw new ProviderError(`No se pudo conectar con Claude: ${error.message}`, 502);
  }

  if (!response.ok || !response.body) throw await readError(response);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  const handleLine = (rawLine) => {
    const line = String(rawLine).trim();
    if (!line.startsWith("data:")) return false;
    const data = line.slice(5).trim();
    if (!data) return false;

    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return false;
    }
    if (parsed?.type === "error" || parsed?.error) {
      const message = parsed?.error?.message || parsed?.message || "Error de Claude";
      throw new ProviderError(message, 502);
    }
    if (parsed?.type === "content_block_delta" && parsed?.delta?.type === "text_delta" && parsed.delta.text) {
      handlers.onText?.(parsed.delta.text);
    }
    if (parsed?.type === "message_delta" && parsed?.delta?.stop_reason) {
      finished = true;
      handlers.onFinish?.(mapStop(parsed.delta.stop_reason));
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
        handleLine(line);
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

async function listModels(apiKey, endpoint) {
  const key = cleanKey(apiKey);
  if (!key) throw new ProviderError("Falta la clave de API.", 400);
  const base = resolveBase(endpoint);

  let response;
  try {
    response = await fetch(`${base}/models?limit=1000`, {
      headers: { "x-api-key": key, "anthropic-version": API_VERSION },
    });
  } catch (error) {
    throw new ProviderError(`No se pudo conectar con Claude: ${error.message}`, 502);
  }
  if (!response.ok) throw await readError(response);

  const data = await response.json().catch(() => null);
  const list = (Array.isArray(data?.data) ? data.data : [])
    .map((item) => ({ id: String(item?.id ?? ""), name: String(item?.display_name ?? item?.id ?? "") }))
    .filter((item) => item.id);
  if (!list.length) throw new ProviderError("La lista de modelos vino vacía.", 502);
  return list;
}

async function transcribeAudio() {
  throw new ProviderError("Claude no permite dictado por voz. Cambia a Gemini o ChatGPT para transcribir audio.", 501);
}

async function synthesizeSpeech() {
  throw new ProviderError("Claude no tiene voz neuronal propia.", 501);
}

module.exports = {
  ChatError: ProviderError,
  chatStream,
  listModels,
  transcribeAudio,
  synthesizeSpeech,
  supportsTTS: false,
  supportsTranscription: false,
};
