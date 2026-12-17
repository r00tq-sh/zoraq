#!/usr/bin/env node
/**
 * Genera release/latest.json a partir de los binarios de release/.
 * Ese JSON sirve como "manifest" para el actualizador (endpoint propio).
 *
 * Uso:
 *   node scripts/make-manifest.mjs --base-url=https://github.com/tu-usuario/zoraq/releases/download/v1.0.0
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const baseArg = args.find((item) => item.startsWith("--base-url="));
const baseUrl = baseArg ? baseArg.slice("--base-url=".length).replace(/\/+$/, "") : "";
if (!baseUrl) {
  console.error("Uso: node scripts/make-manifest.mjs --base-url=<url de descarga de los binarios>");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const releaseDir = path.join(root, "release");
if (!fs.existsSync(releaseDir)) {
  console.error("No existe la carpeta release/. Empaqueta primero (npm run dist:win / dist:linux / dist:mac).");
  process.exit(1);
}

const binaryExt = /(?:\.exe|\.AppImage|\.deb|\.rpm|\.tar\.gz|\.dmg|\.zip|\.msi)$/i;
const files = fs
  .readdirSync(releaseDir)
  .filter((name) => binaryExt.test(name))
  .sort();

if (!files.length) {
  console.error("No hay binarios en release/.");
  process.exit(1);
}

const assets = files.map((name) => {
  const full = path.join(releaseDir, name);
  const buffer = fs.readFileSync(full);
  return {
    name,
    url: `${baseUrl}/${encodeURIComponent(name)}`,
    size: buffer.length,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  };
});

let notes = "";
const changelog = path.join(root, "CHANGELOG.md");
if (fs.existsSync(changelog)) {
  const text = fs.readFileSync(changelog, "utf8");
  const start = text.indexOf("## ");
  notes = (start >= 0 ? text.slice(start) : text).trim().slice(0, 4000);
}

const manifest = {
  version: `v${pkg.version}`,
  notes,
  publishedAt: new Date().toISOString(),
  assets,
};

const outFile = path.join(releaseDir, "latest.json");
fs.writeFileSync(outFile, JSON.stringify(manifest, null, 2));
console.log(`Manifiesto de actualización escrito en ${outFile}`);
