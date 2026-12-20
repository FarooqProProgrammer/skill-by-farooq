import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { INSTALL_DIR } from "./catalog.js";

const file = () => join(INSTALL_DIR, "usage.json");
const read = () => { try { return JSON.parse(readFileSync(file(), "utf8")); } catch { return { projects: {} }; } };

export const currentProject = () => process.env.CLAUDE_PROJECT_DIR || process.cwd();

export function recordUse(skillId, project = currentProject()) {
  const db = read();
  const p = (db.projects[project] ||= { skills: {} });
  const e = (p.skills[skillId] ||= { count: 0 });
  e.count++; e.lastUsed = new Date().toISOString();
  mkdirSync(INSTALL_DIR, { recursive: true });
  writeFileSync(file(), JSON.stringify(db, null, 1));
}

// Most recently used first.
export function recentSkills(project = currentProject(), limit = 5) {
  const p = read().projects[project];
  if (!p) return [];
  return Object.entries(p.skills)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.lastUsed.localeCompare(a.lastUsed))
    .slice(0, limit);
}
