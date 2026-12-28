/**
 * Asistente del equipo: ratón y teclado, búsqueda en internet y lectura de páginas.
 * - Windows: proceso PowerShell oculto y persistente (user32.dll).
 * - Linux: xdotool (si está instalado).
 * - macOS: solo búsqueda y lectura de páginas.
 */

const { spawn, execFile } = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");
const google = require("./google.cjs");

const PLATFORM = process.platform;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/* ---------------- Teclado y ratón: Windows ---------------- */

// Script ASCII (sin acentos ni barras invertidas) para que PowerShell 5 lo lea igual en cualquier equipo.
const PS_SCRIPT = `Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ZoraqInput {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint uCode, uint uMapType);
}
"@

$VK = @{
  ctrl=0x11; control=0x11; alt=0x12; shift=0x10; win=0x5B; windows=0x5B;
  enter=0x0D; return=0x0D; esc=0x1B; escape=0x1B; tab=0x09; space=0x20;
  backspace=0x08; delete=0x2E; del=0x2E; insert=0x2D;
  up=0x26; down=0x28; left=0x25; right=0x27;
  home=0x24; end=0x23; pageup=0x21; pagedown=0x22
}
$EXT = @(0x21,0x22,0x23,0x24,0x25,0x26,0x27,0x28,0x2D,0x2E,0x5B,0x5C,0x5D)

function Get-Vk([string]$name) {
  $key = $name.ToLower()
  if ($VK.ContainsKey($key)) { return [byte]$VK[$key] }
  if ($key.Length -eq 1) { return [byte][char]::ToUpper($key[0]) }
  if ($key -match '^f([1-9]|1[0-2])$') { return [byte](0x6F + [int]$Matches[1]) }
  throw "Tecla desconocida: $name"
}

function Press-Key([byte]$vk, [bool]$down) {
  $scan = [byte][ZoraqInput]::MapVirtualKey([uint32]$vk, 0)
  $flags = 0
  if (-not $down) { $flags = 2 }
  if ($EXT -contains [int]$vk) { $flags = $flags -bor 1 }
  [ZoraqInput]::keybd_event($vk, $scan, [uint32]$flags, [UIntPtr]::Zero)
}

function Send-Combo([object]$keys) {
  $list = @()
  foreach ($k in @($keys)) {
    foreach ($part in ([string]$k -split '[+,]')) {
      if ($part.Trim()) { $list += $part.Trim() }
    }
  }
  $codes = @()
  foreach ($k in $list) { $codes += (Get-Vk $k) }
  foreach ($c in $codes) { Press-Key $c $true; Start-Sleep -Milliseconds 25 }
  for ($i = $codes.Count - 1; $i -ge 0; $i--) { Press-Key $codes[$i] $false; Start-Sleep -Milliseconds 20 }
}

function Move-Mouse([int]$x, [int]$y) { [void][ZoraqInput]::SetCursorPos($x, $y) }

$utf8 = New-Object System.Text.UTF8Encoding($false)
$reader = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), $utf8)
$writer = New-Object System.IO.StreamWriter([Console]::OpenStandardOutput(), $utf8)
$writer.AutoFlush = $true
$writer.WriteLine("READY")

while ($true) {
  $line = $reader.ReadLine()
  if ($null -eq $line) { break }
  if (-not $line.Trim()) { continue }
  try {
    $cmd = $line | ConvertFrom-Json
    switch ($cmd.op) {
      "move" { Move-Mouse ([int]$cmd.x) ([int]$cmd.y) }
      "click" {
        Move-Mouse ([int]$cmd.x) ([int]$cmd.y)
        Start-Sleep -Milliseconds 60
        $down = 0x0002
        $up = 0x0004
        if ($cmd.button -eq "derecho") { $down = 0x0008; $up = 0x0010 }
        elseif ($cmd.button -eq "central") { $down = 0x0020; $up = 0x0040 }
        $times = 1
        if ([int]$cmd.veces -ge 2) { $times = 2 }
        for ($i = 0; $i -lt $times; $i++) {
          [ZoraqInput]::mouse_event([uint32]$down, 0, 0, 0, [UIntPtr]::Zero)
          Start-Sleep -Milliseconds 40
          [ZoraqInput]::mouse_event([uint32]$up, 0, 0, 0, [UIntPtr]::Zero)
          Start-Sleep -Milliseconds 80
        }
      }
      "drag" {
        Move-Mouse ([int]$cmd.x1) ([int]$cmd.y1)
        Start-Sleep -Milliseconds 80
        [ZoraqInput]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
        Start-Sleep -Milliseconds 80
        $steps = 12
        for ($i = 1; $i -le $steps; $i++) {
          $x = [int]($cmd.x1 + ($cmd.x2 - $cmd.x1) * $i / $steps)
          $y = [int]($cmd.y1 + ($cmd.y2 - $cmd.y1) * $i / $steps)
          Move-Mouse $x $y
          Start-Sleep -Milliseconds 20
        }
        [ZoraqInput]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
      }
      "scroll" {
        Move-Mouse ([int]$cmd.x) ([int]$cmd.y)
        Start-Sleep -Milliseconds 40
        $notches = [Math]::Max(-20, [Math]::Min(20, [int]$cmd.notas))
        $delta = -120
        if ($notches -gt 0) { $delta = 120 }
        for ($i = 0; $i -lt [Math]::Abs($notches); $i++) {
          [ZoraqInput]::mouse_event(0x0800, 0, 0, $delta, [UIntPtr]::Zero)
          Start-Sleep -Milliseconds 40
        }
      }
      "key" { Send-Combo $cmd.teclas }
      "type" {
        [System.Windows.Forms.Clipboard]::SetText([string]$cmd.texto)
        Start-Sleep -Milliseconds 80
        Send-Combo @("ctrl", "v")
        Start-Sleep -Milliseconds 80
      }
      default { throw "Orden desconocida" }
    }
    $writer.WriteLine('{"ok":true}')
  } catch {
    $msg = $_.Exception.Message
    $msg = $msg.Replace([char]13, ' ').Replace([char]10, ' ').Replace('"', "'")
    $writer.WriteLine('{"ok":false,"error":"' + $msg + '"}')
  }
}
`;

let worker = null;
let workerBuffer = "";
const workerPending = [];

function psScriptPath() {
  const file = path.join(os.tmpdir(), "zoraq-asistente-input-v1.ps1");
  try {
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8").includes("ZoraqInput")) return file;
  } catch {
    /* se vuelve a escribir */
  }
  fs.writeFileSync(file, "\uFEFF" + PS_SCRIPT, "utf8");
  return file;
}

function rejectWorker(error) {
  for (const item of workerPending.splice(0)) {
    clearTimeout(item.timer);
    item.reject(error);
  }
}

function stop() {
  if (worker) {
    try {
      worker.stdin.end();
    } catch {
      /* ya cerrado */
    }
    try {
      worker.kill();
    } catch {
      /* ya cerrado */
    }
    worker = null;
  }
  rejectWorker(new Error("Control del equipo detenido."));
}

function ensureWorker() {
  if (worker && !worker.killed && worker.exitCode === null) return worker;
  const file = psScriptPath();
  const child = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-STA", "-File", file], {
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
  worker = child;
  workerBuffer = "";

  let readyResolve;
  let readyReject;
  child.ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  const readyTimer = setTimeout(() => readyReject(new Error("El control de entrada tardó demasiado en iniciar.")), 15000);

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    if (worker !== child) return;
    workerBuffer += chunk;
    let idx;
    while ((idx = workerBuffer.indexOf("\n")) >= 0) {
      const line = workerBuffer.slice(0, idx).trim();
      workerBuffer = workerBuffer.slice(idx + 1);
      if (!line) continue;
      if (line === "READY") {
        clearTimeout(readyTimer);
        readyResolve();
        continue;
      }
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      const item = workerPending.shift();
      if (!item) continue;
      clearTimeout(item.timer);
      if (message.ok) item.resolve();
      else item.reject(new Error(message.error || "La acción falló."));
    }
  });
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", () => {});
  child.on("error", (error) => {
    clearTimeout(readyTimer);
    readyReject(new Error(`No se pudo iniciar PowerShell: ${error.message}`));
  });
  child.on("exit", () => {
    if (worker !== child) return;
    worker = null;
    clearTimeout(readyTimer);
    readyReject(new Error("El control de entrada se cerró."));
    rejectWorker(new Error("El control de entrada se cerró."));
  });
  return child;
}

async function sendToWorker(command) {
  const child = ensureWorker();
  await child.ready;
  return new Promise((resolve, reject) => {
    const item = {
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = workerPending.indexOf(item);
        if (index >= 0) workerPending.splice(index, 1);
        reject(new Error("La acción no respondió a tiempo."));
      }, 20000),
    };
    workerPending.push(item);
    try {
      child.stdin.write(`${JSON.stringify(command)}\n`);
    } catch {
      clearTimeout(item.timer);
      const index = workerPending.indexOf(item);
      if (index >= 0) workerPending.splice(index, 1);
      reject(new Error("No se pudo enviar la acción."));
    }
  });
}

/* ---------------- Teclado y ratón: Linux ---------------- */

function runXdotool(args) {
  return new Promise((resolve, reject) => {
    execFile("xdotool", args, { timeout: 8000 }, (error, stdout, stderr) => {
      if (error) {
        if (error.code === "ENOENT") {
          reject(new Error("Falta xdotool. Instálalo con: sudo apt install xdotool"));
        } else {
          reject(new Error(String(stderr || error.message || "xdotool falló").trim().slice(0, 200)));
        }
      } else {
        resolve(stdout);
      }
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function linuxAction(action) {
  const kind = action.accion;
  if (kind === "mover") return runXdotool(["mousemove", String(Math.round(action.x)), String(Math.round(action.y))]);
  if (kind === "clic") {
    const button = action.boton === "derecho" ? "3" : action.boton === "central" ? "2" : "1";
    const times = action.veces >= 2 ? "2" : "1";
    await runXdotool(["mousemove", String(Math.round(action.x)), String(Math.round(action.y))]);
    return runXdotool(["click", "--repeat", times, "--delay", "90", button]);
  }
  if (kind === "arrastrar") {
    await runXdotool(["mousemove", String(Math.round(action.x1)), String(Math.round(action.y1))]);
    await runXdotool(["mousedown", "1"]);
        for (let i = 1; i <= 10; i += 1) {
      const x = Math.round(action.x1 + ((action.x2 - action.x1) * i) / 10);
      const y = Math.round(action.y1 + ((action.y2 - action.y1) * i) / 10);
      await runXdotool(["mousemove", String(x), String(y)]);
      await sleep(15);
    }
    return runXdotool(["mouseup", "1"]);
  }
  if (kind === "scroll") {
    const notches = Math.max(-20, Math.min(20, Number(action.notas) || 0));
    const button = notches >= 0 ? "4" : "5";
    await runXdotool(["mousemove", String(Math.round(action.x)), String(Math.round(action.y))]);
    if (!notches) return undefined;
    return runXdotool(["click", "--repeat", String(Math.abs(notches)), "--delay", "40", button]);
  }
  if (kind === "tecla") {
    const combo = (action.teclas || []).join("+");
    return runXdotool(["key", "--clearmodifiers", combo]);
  }
  if (kind === "escribir") {
    return runXdotool(["type", "--clearmodifiers", "--delay", "12", "--", String(action.texto || "")]);
  }
  throw new Error(`Acción no válida: ${kind}`);
}

/* ---------------- Acciones ---------------- */

function requiredNumber(value, label) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Falta ${label}.`);
  return n;
}

async function runAction(action) {
  const kind = String(action?.accion || "").toLowerCase();
  const text = String(action?.texto ?? "");
  if (text.length > 4000) throw new Error("El texto es demasiado largo (máximo 4000 caracteres).");

  if (PLATFORM === "win32") {
    if (kind === "mover") {
      return sendToWorker({ op: "move", x: Math.round(requiredNumber(action.x, "la X")), y: Math.round(requiredNumber(action.y, "la Y")) });
    }
    if (kind === "clic") {
      return sendToWorker({
        op: "click",
        x: Math.round(requiredNumber(action.x, "la X")),
        y: Math.round(requiredNumber(action.y, "la Y")),
        button: action.boton === "derecho" || action.boton === "central" ? action.boton : "izquierdo",
        veces: action.veces >= 2 ? 2 : 1,
      });
    }
    if (kind === "arrastrar") {
      return sendToWorker({
        op: "drag",
        x1: Math.round(requiredNumber(action.x1, "la X inicial")),
        y1: Math.round(requiredNumber(action.y1, "la Y inicial")),
        x2: Math.round(requiredNumber(action.x2, "la X final")),
        y2: Math.round(requiredNumber(action.y2, "la Y final")),
      });
    }
    if (kind === "scroll") {
      return sendToWorker({
        op: "scroll",
        x: Math.round(requiredNumber(action.x, "la X")),
        y: Math.round(requiredNumber(action.y, "la Y")),
        notas: Math.max(-20, Math.min(20, Math.round(Number(action.notas) || 0))),
      });
    }
    if (kind === "tecla") {
      const keys = Array.isArray(action.teclas) ? action.teclas : [];
      if (!keys.length) throw new Error("Faltan las teclas.");
      return sendToWorker({ op: "key", teclas: keys });
    }
    if (kind === "escribir") {
      return sendToWorker({ op: "type", texto: text });
    }
    throw new Error(`Acción no válida: ${kind}`);
  }

  if (PLATFORM === "linux") return linuxAction(action);
  throw new Error("El control del ratón y del teclado solo está disponible en Windows y Linux.");
}

/* ---------------- Internet: buscar y leer páginas ---------------- */

function fromCodePoint(value) {
  try {
    return String.fromCodePoint(value);
  } catch {
    return "";
  }
}

function decodeEntities(input) {
  return String(input || "")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => fromCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function htmlToText(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<(script|style|noscript|svg|head|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/?(?:p|div|br|li|tr|h[1-6]|section|article|header|footer|table)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

async function fetchText(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "user-agent": USER_AGENT,
      "accept-language": "es-ES,es;q=0.9,en;q=0.6",
      accept: "text/html,application/xhtml+xml,application/json;q=0.8,*/*;q=0.5",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(options.timeout || 12000),
  });
  if (!response.ok) throw new Error(`la web respondió ${response.status}`);
  const body = await response.text();
  return { text: body.slice(0, 900000), url: response.url || url };
}

function cleanDuckUrl(href) {
  let value = decodeEntities(href).trim();
  if (value.startsWith("//")) value = `https:${value}`;
  try {
    const url = new URL(value);
    const target = url.searchParams.get("uddg");
    if (target) return decodeURIComponent(target);
  } catch {
    /* se devuelve tal cual */
  }
  return value;
}

function parseDuckDuckGo(html) {
  const results = [];
  const anchor = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchor.exec(String(html || "")))) {
    const attrs = match[1];
    const cls = (attrs.match(/class=["']([^"']*)["']/i) || [])[1] || "";
    const href = (attrs.match(/href=["']([^"']*)["']/i) || [])[1] || "";
    const body = htmlToText(match[2]);
    if (!body) continue;
    if (/result__a|result-link/i.test(cls)) {
      const url = cleanDuckUrl(href);
      if (!/^https?:\/\//i.test(url)) continue;
      results.push({ title: body.slice(0, 160), url, snippet: "" });
    } else if (/result__snippet|result-snippet/i.test(cls) && results.length) {
      const last = results[results.length - 1];
      if (!last.snippet) last.snippet = body.slice(0, 320);
    }
  }
  return results;
}

async function searchWeb(query) {
  const q = String(query || "").trim().slice(0, 300);
  if (!q) return { ok: false, error: "Falta el texto de la búsqueda." };
  try {
    let results = [];
    try {
      const response = await fetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`);
      results = parseDuckDuckGo(response.text);
    } catch {
      /* se prueba la versión ligera */
    }
    if (!results.length) {
      const response = await fetchText(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(q)}`);
      results = parseDuckDuckGo(response.text);
    }
    results = results.slice(0, 6);
    if (!results.length) return { ok: false, error: "La búsqueda no devolvió resultados. Prueba con otras palabras." };
    return { ok: true, results };
  } catch (error) {
    return { ok: false, error: `No se pudo buscar: ${error?.message || "sin conexión"}.` };
  }
}

async function readPage(url) {
  let target;
  try {
    target = new URL(String(url || "").trim());
  } catch {
    return { ok: false, error: "URL no válida." };
  }
  if (!/^https?:$/.test(target.protocol)) return { ok: false, error: "Solo se pueden leer páginas http o https." };
  try {
    const response = await fetchText(target.href, { timeout: 15000 });
    const text = htmlToText(response.text).slice(0, 7000);
    if (!text) return { ok: false, error: "La página no tiene texto legible." };
    return { ok: true, url: response.url, text };
  } catch (error) {
    return { ok: false, error: `No se pudo leer la página: ${error?.message || "sin conexión"}.` };
  }
}

/** Ejecuta una acción de Google Workspace con los interruptores activos. */
async function runGoogleAction(params = {}) {
  const action = params?.action && typeof params.action === "object" ? params.action : null;
  if (!action) return { ok: false, error: "Acción de Google no válida." };
  const enabled = params?.enabled && typeof params.enabled === "object" ? params.enabled : {};
  return google.runAction(action, enabled);
}

module.exports = { runAction, searchWeb, readPage, runGoogleAction, stop };
