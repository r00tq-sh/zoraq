/**
 * Actualizador de Zoraq: comprueba un manifiesto JSON (GitHub Releases o endpoint
 * propio), descarga el binario de la plataforma actual y lo abre para instalar.
 */

const { app, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

// Repositorio por defecto. Cámbialo por el tuyo o indica otra URL en Ajustes.
const DEFAULT_MANIFEST_URL = "https://api.github.com/repos/r00tq-sh/zoraq/releases/latest";

function validHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function parseVersion(value) {
  const text = String(value ?? "").trim().replace(/^v/i, "");
  const [core, suffix = ""] = text.split("-", 2);
  const nums = core
    .split(".")
    .map((part) => Number.parseInt(part, 10))
    .map((part) => (Number.isFinite(part) && part >= 0 ? part : 0));
  while (nums.length < 3) nums.push(0);
  return { nums: nums.slice(0, 4), pre: suffix };
}

/** Devuelve true si latest es más nueva que current. */
function isNewer(current, latest) {
  const a = parseVersion(current);
  const b = parseVersion(latest);
  if (!b.nums.some((n) => n > 0)) return false;
  for (let i = 0; i < Math.max(a.nums.length, b.nums.length); i += 1) {
    const x = a.nums[i] ?? 0;
    const y = b.nums[i] ?? 0;
    if (y > x) return true;
    if (y < x) return false;
  }
  // Misma versión numérica: una estable es más nueva que una preliminar.
  if (a.pre && !b.pre) return true;
  return false;
}

function pickAsset(assets, platform = process.platform, arch = process.arch) {
  const list = Array.isArray(assets) ? assets : [];
  if (!list.length) return null;
  const names = (item) => String(item?.name || item?.url || "").toLowerCase();
  const isArm = arch === "arm64" || arch === "aarch64";
  const archOk = (item) => {
    const name = names(item);
    const armNamed = /arm64|aarch64/.test(name);
    const intelNamed = /x64|amd64|x86_64|intel/.test(name);
    if (isArm) return armNamed || !intelNamed;
    return !armNamed;
  };

  let patterns;
  if (platform === "win32") {
    patterns = [/\.exe$/, /win.*\.zip$/, /\.msi$/];
  } else if (platform === "darwin") {
    patterns = [/\.dmg$/, /\.zip$/];
  } else {
    patterns = [/\.appimage$/i, /\.deb$/, /\.tar\.gz$/, /\.rpm$/];
  }

  for (const pattern of patterns) {
    const match = list.find((item) => pattern.test(names(item)) && archOk(item));
    if (match) return match;
  }
  return list.find((item) => patterns[0].test(names(item))) || list[0];
}

function parseManifest(data, currentVersion) {
  const latestVersion = String(data?.tag_name || data?.version || data?.latest || data?.latestVersion || "")
    .trim()
    .replace(/^v/i, "");
  const notes = String(data?.body || data?.notes || data?.changelog || "").trim();
  let assets = [];

  if (Array.isArray(data?.assets)) {
    assets = data.assets
      .map((item) => ({
        name: String(item?.name || ""),
        url: String(item?.browser_download_url || item?.url || ""),
        size: Number(item?.size) || 0,
      }))
      .filter((item) => item.url);
  } else if (Array.isArray(data?.downloads)) {
    assets = data.downloads
      .map((item) => ({ name: String(item?.name || ""), url: String(item?.url || ""), size: Number(item?.size) || 0 }))
      .filter((item) => item.url);
  }

  const single = data?.url || data?.downloadUrl || data?.download_url;
  if (!assets.length && single) {
    assets = [
      {
        name: String(data?.name || path.basename(String(single).split("?")[0]) || "Zoraq-update"),
        url: String(single),
        size: Number(data?.size) || 0,
      },
    ];
  }

  const asset = pickAsset(assets);
  return {
    latestVersion,
    notes,
    assets,
    asset: asset ? { name: asset.name || path.basename(String(asset.url).split("?")[0]), url: asset.url, size: asset.size || 0 } : null,
    available: Boolean(latestVersion) && isNewer(currentVersion, latestVersion),
  };
}

async function checkForUpdates({ manifestUrl, currentVersion } = {}) {
  const url = String(manifestUrl || DEFAULT_MANIFEST_URL).trim();
  if (!validHttpUrl(url)) throw new Error("La URL de actualizaciones no es válida.");

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": `Zoraq/${currentVersion || "0.0.0"}`,
      },
    });
  } catch (error) {
    throw new Error(`No se pudo conectar con el servidor de actualizaciones: ${error.message}`);
  }
  if (!response.ok) throw new Error(`El servidor de actualizaciones respondió ${response.status}.`);

  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object") throw new Error("El manifiesto de actualización no es JSON válido.");

  const parsed = parseManifest(data, currentVersion || app.getVersion());
  return {
    ok: true,
    currentVersion: currentVersion || app.getVersion(),
    latestVersion: parsed.latestVersion || currentVersion,
    available: parsed.available,
    notes: parsed.notes,
    asset: parsed.asset,
    assets: parsed.assets,
  };
}

async function downloadUpdate({ url, name } = {}) {
  if (!validHttpUrl(url)) throw new Error("El enlace de descarga no es válido.");
  const safeName = String(name || path.basename(String(url).split("?")[0]) || "Zoraq-update")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .slice(0, 120);
  if (!safeName) throw new Error("El archivo de actualización no tiene nombre.");

  const dir = path.join(app.getPath("userData"), "updates");
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, safeName);

  let response;
  try {
    response = await fetch(url, { headers: { "User-Agent": `Zoraq/${app.getVersion()}` } });
  } catch (error) {
    throw new Error(`No se pudo descargar la actualización: ${error.message}`);
  }
  if (!response.ok) throw new Error(`La descarga falló (${response.status}).`);

  const buffer = Buffer.from(await response.arrayBuffer());
  const tmp = `${filePath}.download`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, filePath);
  return { ok: true, filePath, name: safeName, bytes: buffer.length };
}

async function installUpdate({ filePath } = {}) {
  const target = String(filePath || "");
  if (!target || !fs.existsSync(target)) throw new Error("No se encontró el archivo descargado.");
  const lower = target.toLowerCase();

  if (process.platform === "linux" && lower.endsWith(".appimage")) {
    fs.chmodSync(target, 0o755);
    const child = spawn(target, [], { detached: true, stdio: "ignore" });
    child.unref();
    return { ok: true, action: "launched", message: "Aplicación actualizada abierta. Cierra esta ventana." };
  }

  if (lower.endsWith(".exe") || lower.endsWith(".dmg") || lower.endsWith(".msi") || lower.endsWith(".pkg")) {
    const error = await shell.openPath(target);
    if (error) throw new Error(error);
    return { ok: true, action: "opened", message: "Instalador abierto. Sigue los pasos para actualizar." };
  }

  shell.showItemInFolder(target);
  return { ok: true, action: "revealed", message: "Archivo descargado. Se abrió su carpeta para instalarlo a mano." };
}

module.exports = {
  DEFAULT_MANIFEST_URL,
  isNewer,
  parseVersion,
  parseManifest,
  pickAsset,
  checkForUpdates,
  downloadUpdate,
  installUpdate,
};
