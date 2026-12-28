#!/usr/bin/env node
/** Comprobación previa al commit: archivos clave, sintaxis y sin claves ni credenciales reales. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const required = [
  "package.json",
  "README.md",
  "LICENSE",
  ".gitignore",
  "electron-builder.yml",
  "src/main/main.cjs",
  "src/main/preload.cjs",
  "src/main/secure-store.cjs",
  "src/main/updater.cjs",
  "src/main/assistant.cjs",
  "src/main/google.cjs",
  "src/main/providers/index.cjs",
  "src/main/providers/gemini.cjs",
  "src/main/providers/openai.cjs",
  "src/main/providers/anthropic.cjs",
  "src/main/providers/common.cjs",
  "src/renderer/index.html",
  "src/renderer/widget.html",
  "src/renderer/app.js",
  "src/renderer/widget.js",
  "src/renderer/widget.css",
  "scripts/build.cjs",
  "scripts/make-manifest.mjs",
  ".github/workflows/build.yml",
];

let failed = false;
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) {
    console.error(`FALTA: ${file}`);
    failed = true;
  }
}

// Sintaxis: los módulos principales y la lógica de la interfaz deben compilar.
const syntaxFiles = [
  "src/main/main.cjs",
  "src/main/preload.cjs",
  "src/main/secure-store.cjs",
  "src/main/updater.cjs",
  "src/main/assistant.cjs",
  "src/main/google.cjs",
  "src/main/providers/index.cjs",
  "src/main/providers/gemini.cjs",
  "src/main/providers/openai.cjs",
  "src/main/providers/anthropic.cjs",
  "src/main/providers/common.cjs",
  "src/renderer/app.js",
  "src/renderer/widget.js",
  "src/renderer/capture.js",
  "scripts/build.cjs",
];

for (const rel of syntaxFiles) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  try {
    new vm.Script(fs.readFileSync(file, "utf8"), { filename: rel });
  } catch (error) {
    console.error(`SINTAXIS: ${rel}: ${error.message}`);
    failed = true;
  }
}

const secretPatterns = [
  { name: "Google API key", regex: /AIza[0-9A-Za-z_-]{25,}/ },
  { name: "Google OAuth access token", regex: /ya29\.[0-9A-Za-z_-]{20,}/ },
  { name: "Google OAuth refresh token", regex: /1\/\/[0-9A-Za-z_-]{30,}/ },
  { name: "Google OAuth client secret", regex: /GOCSPX-[0-9A-Za-z_-]{20,}/ },
  { name: "OpenAI API key", regex: /sk-(?:proj-)?[A-Za-z0-9_-]{24,}/ },
  { name: "Anthropic API key", regex: /sk-ant-[A-Za-z0-9_-]{24,}/ },
  { name: "GitHub token", regex: /gh[pousr]_[A-Za-z0-9]{24,}/ },
  { name: "Private key", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const skipDirs = new Set(["node_modules", "release", "dist", "out", ".git", ".cache"]);
const textExt = /\.(?:cjs|mjs|js|ts|json|html|css|md|yml|yaml|txt|sh|bat)$/i;

// Archivos que nunca deben estar dentro del repositorio (aunque estén en .gitignore).
const forbiddenNames = new Set(["credentials.json", "google.json", "tokens.json", "token.json", "oauth-tokens.json"]);

function walk(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".github" && entry.name !== ".gitignore") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      walk(full, list);
    } else if (textExt.test(entry.name)) {
      list.push(full);
    }
  }
  return list;
}

function findForbidden(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".github") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      findForbidden(full, list);
    } else {
      const name = entry.name.toLowerCase();
      if (forbiddenNames.has(name) || /^client_secret.*\.json$/.test(name) || /credentials.*\.json$/.test(name)) {
        list.push(full);
      }
    }
  }
  return list;
}

for (const file of findForbidden(root)) {
  console.error(`CREDENCIALES EN EL REPOSITORIO: ${path.relative(root, file)} (bórralo o muévelo fuera del proyecto)`);
  failed = true;
}

for (const file of walk(root)) {
  if (file.endsWith(path.join("scripts", "check.mjs"))) continue;
  const text = fs.readFileSync(file, "utf8");
  for (const pattern of secretPatterns) {
    if (pattern.regex.test(text)) {
      console.error(`POSIBLE SECRETO (${pattern.name}) en ${path.relative(root, file)}`);
      failed = true;
    }
  }
}

const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
for (const name of ["credentials.json", "google.json"]) {
  if (!new RegExp(`^\\s*${name.replace(".", "\\.")}\\s*$`, "m").test(gitignore)) {
    console.error(`.gitignore debe incluir ${name}`);
    failed = true;
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
if (!pkg.main || !fs.existsSync(path.join(root, pkg.main))) {
  console.error("package.json: main no apunta a un archivo existente.");
  failed = true;
}
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(String(pkg.version || ""))) {
  console.error("package.json: versión no válida.");
  failed = true;
}

if (failed) process.exit(1);
console.log("OK: estructura, sintaxis y seguridad correctas (sin claves, tokens ni credentials.json).");
