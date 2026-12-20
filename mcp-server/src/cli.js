#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync, cpSync } from "node:fs";
import { join, basename } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { INSTALL_DIR, catalogDir } from "./catalog.js";
import { startServer } from "./server.js";

const VERSION = "1.1.0";
const REPO = "FarooqProProgrammer/skill-by-farooq";
const RAW = `https://raw.githubusercontent.com/${REPO}/main/catalog`;
const MCP_NAME = "skill-by-farooq";
const isExe = !!process.pkg || /skill-by-farooq(\.exe)?$/i.test(basename(process.execPath));
const versionFile = join(INSTALL_DIR, "version.json");
const exeName = process.platform === "win32" ? "skill-by-farooq.exe" : "skill-by-farooq";

const installed = () => existsSync(versionFile) ? JSON.parse(readFileSync(versionFile, "utf8")) : null;
const cmp = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

function launcher() {
  // What an MCP client should run to start the server.
  return isExe ? { command: join(INSTALL_DIR, exeName), args: ["serve"] }
    : { command: process.execPath, args: [process.argv[1], "serve"] };
}

function registerWithClaude() {
  const { command, args } = launcher();
  try {
    spawnSync("claude", ["mcp", "remove", MCP_NAME, "--scope", "user"], { stdio: "ignore" });
    execFileSync("claude", ["mcp", "add", MCP_NAME, "--scope", "user", "--", command, ...args], { stdio: "pipe" });
    console.log("Registered with Claude Code (user scope).");
  } catch {
    console.log("Claude Code CLI not found. Add this to your MCP client config manually:");
    console.log(JSON.stringify({ mcpServers: { [MCP_NAME]: { command, args } } }, null, 2));
  }
}

async function fetchLatestCatalog() {
  const dest = join(INSTALL_DIR, "catalog");
  mkdirSync(dest, { recursive: true });
  let updated = 0;
  for (const f of ["skills.json", "resources.json"]) {
    try {
      const r = await fetch(`${RAW}/${f}`);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const body = await r.text();
      JSON.parse(body);
      writeFileSync(join(dest, f), body);
      updated++;
    } catch (e) { console.log(`Could not fetch latest ${f} (${e.message}); keeping current copy.`); }
  }
  return updated;
}

function copyBundled() {
  const dest = join(INSTALL_DIR, "catalog");
  mkdirSync(dest, { recursive: true });
  const src = catalogDir();
  for (const f of ["skills.json", "resources.json"]) if (existsSync(join(src, f))) copyFileSync(join(src, f), join(dest, f));
}

function copyExe() {
  if (isExe) copyFileSync(process.execPath, join(INSTALL_DIR, exeName));
}

async function install() {
  if (installed()) { console.log(`Already installed (v${installed().version}). Use "update" instead.`); return update(); }
  mkdirSync(INSTALL_DIR, { recursive: true });
  copyBundled(); copyExe();
  await fetchLatestCatalog();
  writeFileSync(versionFile, JSON.stringify({ version: VERSION, installedAt: new Date().toISOString() }));
  registerWithClaude();
  console.log(`Installed v${VERSION} to ${INSTALL_DIR}`);
}

async function update() {
  const cur = installed();
  if (!cur) { console.log("Not installed yet — installing."); return install(); }
  const change = cmp(VERSION, cur.version);
  if (change > 0) {
    copyBundled(); copyExe();   // newer program bundled in this exe
    console.log(`Updated program v${cur.version} -> v${VERSION}`);
  } else if (change < 0) {
    console.log(`This installer (v${VERSION}) is older than the installed v${cur.version}; program left untouched.`);
  } else console.log(`Program already at v${VERSION}.`);
  const n = await fetchLatestCatalog();
  writeFileSync(versionFile, JSON.stringify({ version: change > 0 ? VERSION : cur.version, installedAt: cur.installedAt, updatedAt: new Date().toISOString() }));
  registerWithClaude();
  console.log(n ? "Skill catalog refreshed from GitHub." : "Catalog unchanged.");
}

function uninstall() {
  spawnSync("claude", ["mcp", "remove", MCP_NAME, "--scope", "user"], { stdio: "ignore" });
  rmSync(INSTALL_DIR, { recursive: true, force: true });
  console.log("Uninstalled.");
}

function status() {
  const cur = installed();
  console.log(cur ? `Installed: v${cur.version} at ${INSTALL_DIR}` : "Not installed");
  console.log(`This build: v${VERSION}`);
}

async function menu() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const cur = installed();
  console.log(`\nSkill by Farooq v${VERSION}\n`);
  if (!cur) {
    console.log("1) Install\n2) Exit");
    if ((await rl.question("> ")).trim() === "1") await install();
  } else {
    // Already installed: offer Update (never "Reinstall").
    const newer = cmp(VERSION, cur.version) > 0;
    console.log(`Installed version: v${cur.version}`);
    console.log(`1) Update${newer ? ` (v${cur.version} -> v${VERSION}, plus latest skills)` : " (refresh to latest skills)"}\n2) Uninstall\n3) Exit`);
    const a = (await rl.question("> ")).trim();
    if (a === "1") await update(); else if (a === "2") uninstall();
  }
  try { await rl.question("\nPress Enter to close..."); } catch {}
  rl.close();
}

async function main() {
  const cmd = process.argv[2];
  if (cmd === "serve") await startServer(VERSION);
  else if (cmd === "install") await install();
  else if (cmd === "update") await update();
  else if (cmd === "uninstall") uninstall();
  else if (cmd === "status") status();
  else if (cmd === "--version" || cmd === "-v") console.log(VERSION);
  else if (cmd && cmd !== "menu") console.log("Usage: skill-by-farooq [install|update|uninstall|status|serve]");
  else await menu();
}
main().catch(e => { console.error(e.message); process.exit(1); });
