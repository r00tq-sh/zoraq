/**
 * Registro de proveedores de IA. Todos comparten la misma interfaz:
 *   chatStream(options, handlers)
 *   listModels(apiKey, endpoint, provider)
 *   transcribeAudio(options)
 *   synthesizeSpeech(options)
 */

const gemini = require("./gemini.cjs");
const openai = require("./openai.cjs");
const anthropic = require("./anthropic.cjs");
const { ProviderError, abortError } = require("./common.cjs");

const PROVIDERS = {
  gemini: {
    id: "gemini",
    label: "Gemini (Google)",
    adapter: gemini,
    defaultModel: "gemini-3.5-flash-lite",
    defaultBaseUrl: "",
    supportsTranscription: true,
    supportsTTS: true,
    keyHint: "AIza…",
  },
  openai: {
    id: "openai",
    label: "ChatGPT (OpenAI)",
    adapter: openai,
    defaultModel: "gpt-4o-mini",
    defaultBaseUrl: "https://api.openai.com/v1",
    supportsTranscription: true,
    supportsTTS: false,
    keyHint: "sk-…",
  },
  anthropic: {
    id: "anthropic",
    label: "Claude (Anthropic)",
    adapter: anthropic,
    defaultModel: "claude-sonnet-4-5",
    defaultBaseUrl: "https://api.anthropic.com/v1",
    supportsTranscription: false,
    supportsTTS: false,
    keyHint: "sk-ant-…",
  },
  ollama: {
    id: "ollama",
    label: "Ollama (modelos locales)",
    adapter: openai,
    defaultModel: "",
    defaultBaseUrl: "http://127.0.0.1:11434",
    supportsTranscription: false,
    supportsTTS: false,
    keyHint: "Opcional en Ollama",
  },
  custom: {
    id: "custom",
    label: "Compatible OpenAI / endpoint propio",
    adapter: openai,
    defaultModel: "",
    defaultBaseUrl: "",
    supportsTranscription: true,
    supportsTTS: false,
    keyHint: "Tu clave",
  },
};

function catalog() {
  return Object.values(PROVIDERS).map(({ adapter, ...info }) => info);
}

function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS.gemini;
}

function normalizeId(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(PROVIDERS, id) ? id : "gemini";
}

/** Gemini devuelve un Response SSE; aquí se convierte a la interfaz común de callbacks. */
async function geminiChatStream(options, handlers = {}) {
  const response = await gemini.streamChat({
    apiKey: options.apiKey,
    model: options.model,
    system: options.system,
    temperature: options.temperature,
    endpoint: options.endpoint,
    messages: options.messages,
    webSearch: options.webSearch === true,
    signal: options.signal,
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let stop = false;

  const handleLine = (rawLine) => {
    const line = String(rawLine).trim();
    if (!line.startsWith("data:")) return false;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return false;

    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return false;
    }
    if (parsed.error) {
      throw new ProviderError(parsed.error.message || "Error de la IA", 502);
    }

    const candidate = parsed.candidates?.[0];
    let text = "";
    for (const part of candidate?.content?.parts ?? []) {
      if (part.thought) continue;
      if (typeof part.text === "string") text += part.text;
    }
    if (text) handlers.onText?.(text);
    if (candidate?.finishReason && candidate.finishReason !== "STOP") {
      handlers.onFinish?.(candidate.finishReason);
    }
    return false;
  };

  try {
    while (!stop) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        if (handleLine(line)) {
          stop = true;
          break;
        }
      }
    }
    if (!stop) {
      buffer += decoder.decode();
      if (buffer.trim()) handleLine(buffer);
    }
    if (stop) {
      try {
        await reader.cancel();
      } catch {
        /* ya cerrado */
      }
    }
  } catch (error) {
    if (error?.name === "AbortError" || options.signal?.aborted) throw abortError();
    throw error;
  }
}

async function chatStream(payload, handlers = {}) {
  const providerId = normalizeId(payload?.provider);
  if (providerId === "gemini") return geminiChatStream(payload, handlers);
  const provider = getProvider(providerId);
  return provider.adapter.chatStream({ ...payload, provider: providerId }, handlers);
}

async function listModels(providerId, apiKey, endpoint) {
  const id = normalizeId(providerId);
  if (id === "gemini") return gemini.listModels(apiKey, endpoint);
  const provider = getProvider(id);
  return provider.adapter.listModels(apiKey, endpoint, id);
}

async function transcribeAudio(params = {}) {
  const id = normalizeId(params.provider);
  if (id === "gemini") {
    return gemini.transcribeAudio({
      apiKey: params.apiKey,
      model: params.model,
      data: params.data,
      mimeType: params.mimeType,
      language: params.language,
      endpoint: params.endpoint,
      signal: params.signal,
    });
  }
  const provider = getProvider(id);
  return provider.adapter.transcribeAudio({ ...params, provider: id });
}

async function synthesizeSpeech(params = {}) {
  const id = normalizeId(params.provider);
  if (id !== "gemini") {
    const provider = getProvider(id);
    return provider.adapter.synthesizeSpeech(params);
  }
  return gemini.synthesizeSpeech({
    apiKey: params.apiKey,
    text: params.text,
    voice: params.voice,
    style: params.style,
    signal: params.signal,
    endpoint: params.endpoint,
  });
}

module.exports = {
  PROVIDERS,
  catalog,
  getProvider,
  normalizeId,
  chatStream,
  listModels,
  transcribeAudio,
  synthesizeSpeech,
  ProviderError,
  TTS_VOICES: gemini.TTS_VOICES,
};
