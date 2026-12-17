/** Utilidades compartidas por los adaptadores de proveedores de IA. */

class ProviderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ChatError";
    this.status = status;
  }
}

function cleanKey(value) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanEndpoint(value) {
  return typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";
}

function abortError() {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}

function clampTemperature(value, min = 0, max = 2, fallback = 0.8) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function errorMessageOf(status, raw) {
  let message = `Error ${status}`;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) message = parsed.error.message;
    else if (typeof parsed?.error === "string") message = parsed.error;
    else if (parsed?.message) message = parsed.message;
  } catch {
    if (raw) message = String(raw).slice(0, 400);
  }
  return message;
}

async function readError(response) {
  const raw = await response.text().catch(() => "");
  return new ProviderError(errorMessageOf(response.status, raw), response.status || 502);
}

/**
 * Convierte los mensajes de Zoraq al formato de chat de OpenAI/Anthropic.
 * Los adjuntos de imagen se envían como imagen; el resto se describe como texto.
 */
function plainTextOf(message) {
  const text = typeof message?.text === "string" ? message.text.trim() : "";
  const names = (message?.attachments ?? []).map((file) => file?.name).filter(Boolean);
  if (!names.length) return text;
  const note = `[Archivos adjuntos: ${names.join(", ")}]`;
  return text ? `${text}\n${note}` : note;
}

module.exports = {
  ProviderError,
  cleanKey,
  cleanEndpoint,
  abortError,
  clampTemperature,
  errorMessageOf,
  readError,
  plainTextOf,
};
