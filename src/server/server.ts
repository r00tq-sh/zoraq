/**
 * Servidor local opcional (modo navegador). La app de escritorio no lo necesita.
 * Uso: bun src/server/server.ts  (o npm run web)
 */

import { join, normalize, extname, sep } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const providers = require("../main/providers/index.cjs");

const PORT = Number(process.env.ZORAQ_PORT ?? 4321);
const PUBLIC_DIR = join(import.meta.dir, "..", "renderer");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function handleChat(req: Request): Promise<Response> {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      try {
        await providers.chatStream(
          {
            provider: body?.provider || "gemini",
            apiKey: body?.apiKey || process.env.GEMINI_API_KEY,
            model: body?.model,
            system: body?.system,
            temperature: body?.temperature,
            endpoint: body?.endpoint,
            messages: body?.messages,
            webSearch: body?.webSearch === true,
            signal: req.signal,
          },
          {
            onText: (text: string) => send({ text }),
            onFinish: (reason: string) => send({ finishReason: reason }),
          },
        );
        send({ done: true });
      } catch (error: any) {
        send({ error: error?.message ?? "Error inesperado." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}

async function handleModels(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const provider = url.searchParams.get("provider") || req.headers.get("x-provider") || "gemini";
  const endpoint = url.searchParams.get("endpoint") || "";
  const apiKey =
    req.headers.get("x-api-key")?.trim() ||
    (provider === "gemini" ? process.env.GEMINI_API_KEY?.trim() : "") ||
    "";
  try {
    const models = await providers.listModels(provider, apiKey, endpoint);
    return json({ models });
  } catch (error: any) {
    return json({ error: error?.message ?? "Error inesperado." }, 502);
  }
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: PORT,
  idleTimeout: 255,
  async fetch(req) {
    try {
      return await route(req);
    } catch (error: any) {
      console.error("[zoraq] error interno:", error?.message ?? error);
      return json({ error: "Error inesperado del servidor." }, 500);
    }
  },
});

async function route(req: Request): Promise<Response> {
  const url = new URL(req.url);

  if (url.pathname === "/api/health") return json({ ok: true });
  if (url.pathname === "/api/models") return handleModels(req);
  if (url.pathname === "/api/chat") {
    if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
    return handleChat(req);
  }

  let pathname = url.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    /* ruta con caracteres raros: se deja tal cual */
  }
  if (pathname === "/" || pathname === "") pathname = "/index.html";

  const filePath = normalize(join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + sep) && filePath !== PUBLIC_DIR) {
    return new Response("Prohibido", { status: 403 });
  }

  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return new Response("No encontrado", { status: 404 });
  }

  return new Response(file, {
    headers: {
      "content-type": MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-cache",
    },
  });
}

console.log(`\n  Zoraq (navegador) en http://127.0.0.1:${server.port}`);
console.log("  Deja esta ventana abierta. Ctrl+C para cerrar.\n");

if (!process.env.NO_OPEN) {
  const open =
    process.platform === "win32"
      ? ["cmd.exe", "/c", "start", "", `http://127.0.0.1:${server.port}`]
      : process.platform === "darwin"
        ? ["open", `http://127.0.0.1:${server.port}`]
        : ["xdg-open", `http://127.0.0.1:${server.port}`];
  try {
    Bun.spawn(open, { stdout: "ignore", stderr: "ignore" });
  } catch {
    /* si no se puede abrir el navegador, el usuario entra a mano */
  }
}
