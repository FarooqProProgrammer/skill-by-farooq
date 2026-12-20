#!/usr/bin/env node
// Crawls GitHub repos listed in sources.json, finds every SKILL.md, and writes ../../catalog/skills.json
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { categorize } from "../src/categorize.js";

const here = dirname(fileURLToPath(import.meta.url));
const sources = JSON.parse(readFileSync(join(here, "..", "sources.json"), "utf8"));
const out = join(here, "..", "..", "catalog", "skills.json");

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = {};
  if (!m) return fm;
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^[>|][-+]?$/.test(v)) {
      v = "";
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) v += " " + lines[++i].trim();
    }
    fm[kv[1]] = v.replace(/^["']|["']$/g, "").trim();
  }
  return fm;
}

async function pool(items, n, fn) {
  const res = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k]); }
  }));
  return res;
}

import { mkdtempSync, readdirSync, statSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";

function walk(dir, base = "") {
  const outp = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === ".git" || e.name === "node_modules") continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) outp.push(...walk(join(dir, e.name), rel));
    else if (/^SKILL\.md$/i.test(e.name)) outp.push(rel);
  }
  return outp;
}

const skills = [];
const repoStats = {};
const work = mkdtempSync(join(tmpdir(), "skillsync-"));
for (const repo of sources.repos) {
  try {
    const dest = join(work, repo.replace("/", "__"));
    execFileSync("git", ["clone", "-q", "--depth", "1", `https://github.com/${repo}.git`, dest], { stdio: "pipe", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" }, timeout: 180000 });
    const branch = execFileSync("git", ["-C", dest, "rev-parse", "--abbrev-ref", "HEAD"]).toString().trim();
    const files = walk(dest);
    const ok = [];
    for (const f of files) {
      const text = readFileSync(join(dest, f), "utf8");
      const fm = parseFrontmatter(text);
      const dir = f.includes("/") ? f.replace(/\/SKILL\.md$/i, "") : "";
      const name = fm.name || dir.split("/").pop() || repo.split("/")[1];
      const description = (fm.description || text.replace(/^---[\s\S]*?---/, "").trim().split("\n").find(l => l.trim() && !l.startsWith("#")) || "").slice(0, 600);
      const { category, functionality } = categorize(name, description);
      ok.push({
        id: `${repo}:${dir || "."}`, name, description, category, functionality,
        repo, path: f,
        url: `https://github.com/${repo}/blob/${branch}/${f}`,
        raw: `https://raw.githubusercontent.com/${repo}/${branch}/${f}`
      });
    }
    skills.push(...ok);
    repoStats[repo] = ok.length;
    console.error(`${repo}: ${ok.length} skills`);
    rmSync(dest, { recursive: true, force: true });
  } catch (e) {
    repoStats[repo] = "error: " + String(e.stderr || e.message).split("\n")[0];
    console.error(`${repo}: ${repoStats[repo]}`);
  }
}
rmSync(work, { recursive: true, force: true });
skills.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), repoStats, count: skills.length, skills }, null, 1));
console.error(`Wrote ${skills.length} skills to ${out}`);
