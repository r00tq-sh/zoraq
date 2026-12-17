#!/usr/bin/env node
/**
 * Empaqueta Zoraq con electron-builder.
 * Uso: node scripts/build.cjs --target=win|linux|mac|current [--dir]
 */
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);

function argValue(name, fallback = null) {
  const prefix = `--${name}=`;
  const equals = args.find((item) => item.startsWith(prefix));
  if (equals) return equals.slice(prefix.length);
  const index = args.indexOf(`--${name}`);
  if (index >= 0) {
    const next = args[index + 1];
    return next && !next.startsWith("--") ? next : true;
  }
  return fallback;
}

const target = String(argValue("target", "current"));
const dirOnly = Boolean(argValue("dir", false));
const bin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "electron-builder.cmd" : "electron-builder",
);

if (!fs.existsSync(bin)) {
  console.error("Falta electron-builder. Ejecuta primero: npm install");
  process.exit(1);
}

const flags = [];
if (target === "win") {
  flags.push("--win", "portable", "--x64");
} else if (target === "linux") {
  flags.push("--linux", "AppImage", "deb", "tar.gz", "--x64");
} else if (target === "mac") {
  flags.push("--mac", "dmg", "zip", "--x64", "--arm64");
} else if (process.platform === "darwin") {
  flags.push("--mac", "--dir");
} else if (process.platform === "linux") {
  flags.push("--linux", "AppImage", "--x64");
} else {
  flags.push("--win", "portable", "--x64");
}

if (dirOnly) flags.push("--dir");
if (target === "current" && process.platform !== "linux" && process.platform !== "darwin") {
  flags.push("--dir");
}
flags.push("--publish", "never");

console.log(`> electron-builder ${flags.join(" ")}`);
const result = spawnSync(bin, flags, {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: {
    ...process.env,
    CSC_IDENTITY_AUTO_DISCOVERY: process.env.CSC_IDENTITY_AUTO_DISCOVERY || "false",
  },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
