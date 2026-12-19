#!/usr/bin/env node
/** Comprobación previa al commit: archivos clave presentes y sin claves reales. */
import fs from "node:fs";
import path from "node:path";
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
  "src/main/providers/index.cjs",
  "src/main/providers/gemini.cjs",
  "src/main/providers/openai.cjs",
  "src/main/providers/anthropic.cjs",
  "src/main/providers/common.cjs",
  "src/renderer/index.html",
  "src/renderer/widget.html",
  "src/renderer/app.js",
  "src/renderer/widget.js",
  "src/renderer/zoraq-ui.css",
  "src/renderer/zoraq-app.css",
  "src/renderer/theme.css",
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

const secretPatterns = [
  { name: "Google API key", regex: /AIza[0-9A-Za-z_-]{25,}/ },
  { name: "OpenAI API key", regex: /sk-(?:proj-)?[A-Za-z0-9_-]{24,}/ },
  { name: "Anthropic API key", regex: /sk-ant-[A-Za-z0-9_-]{24,}/ },
  { name: "GitHub token", regex: /gh[pousr]_[A-Za-z0-9]{24,}/ },
  { name: "Private key", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const skipDirs = new Set(["node_modules", "release", "dist", "out", ".git", ".cache"]);
const textExt = /\.(?:cjs|mjs|js|ts|json|html|css|md|yml|yaml|txt|sh|bat)$/i;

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
console.log("OK: estructura completa y sin claves reales detectadas.");
