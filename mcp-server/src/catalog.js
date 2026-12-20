import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const here = typeof __dirname !== "undefined" ? __dirname : dirname(fileURLToPath(import.meta.url));

export const INSTALL_DIR = process.env.SKILL_BY_FAROOQ_HOME || join(homedir(), ".skill-by-farooq");

export function catalogDir() {
  const candidates = [process.env.SKILL_CATALOG_DIR, join(INSTALL_DIR, "catalog"), join(here, "..", "..", "catalog"), join(here, "..", "catalog-bundled"), join(here, "catalog-bundled")].filter(Boolean);
  return candidates.find(d => existsSync(join(d, "skills.json"))) || candidates[candidates.length - 1];
}

function load(file, fallback) {
  try { return JSON.parse(readFileSync(join(catalogDir(), file), "utf8")); } catch { return fallback; }
}

export const loadSkills = () => load("skills.json", { skills: [], count: 0 });
export const loadResources = () => load("resources.json", { resources: [], count: 0 });

export function countBy(items, keyFn) {
  const m = new Map();
  for (const it of items) for (const k of [].concat(keyFn(it))) m.set(k, (m.get(k) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
}

export function searchSkills(skills, q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return skills
    .map(s => {
      const name = s.name.toLowerCase(), desc = s.description.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (name === t) score += 10; else if (name.includes(t)) score += 5;
        if (desc.includes(t)) score += 2;
        if (s.category.toLowerCase().includes(t)) score += 1;
      }
      return [s, score];
    })
    .filter(([, sc]) => sc > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([s]) => s);
}
