#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { recordUse, recentSkills, currentProject } from "./usage.js";
import { loadSkills, loadResources, countBy, searchSkills } from "./catalog.js";

const brief = s => ({ id: s.id, name: s.name, category: s.category, functionality: s.functionality, description: s.description.slice(0, 220), repo: s.repo, url: s.url });
const text = obj => ({ content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 1) }] });
const page = (items, offset, limit) => ({ total: items.length, offset, returned: Math.min(limit, Math.max(0, items.length - offset)), items: items.slice(offset, offset + limit) });

export async function startServer(version = "1.0.0") {
  const server = new McpServer({ name: "skill-by-farooq", version });
  const Page = { limit: z.number().int().min(1).max(100).default(25), offset: z.number().int().min(0).default(0) };

  server.tool("list_categories", "List skill categories (domains) with skill counts. Start here to browse.", {}, async () =>
    text({ categories: countBy(loadSkills().skills, s => s.category) }));

  server.tool("list_functionalities", "List functionality types (what skills do: generate, analyze, automate...) with counts.", {}, async () =>
    text({ functionalities: countBy(loadSkills().skills, s => s.functionality) }));

  server.tool("list_skills", "List skills filtered by category and/or functionality (substring match, case-insensitive).",
    { category: z.string().optional(), functionality: z.string().optional(), repo: z.string().optional(), ...Page },
    async ({ category, functionality, repo, limit, offset }) => {
      let list = loadSkills().skills;
      if (category) list = list.filter(s => s.category.toLowerCase().includes(category.toLowerCase()));
      if (functionality) list = list.filter(s => s.functionality.some(f => f.toLowerCase().includes(functionality.toLowerCase())));
      if (repo) list = list.filter(s => s.repo.toLowerCase().includes(repo.toLowerCase()));
      const p = page(list, offset, limit);
      return text({ ...p, items: p.items.map(brief) });
    });

  server.tool("search_skills", "Keyword search across skill names, descriptions and categories, ranked by relevance.",
    { query: z.string().min(1), ...Page },
    async ({ query, limit, offset }) => {
      const p = page(searchSkills(loadSkills().skills, query), offset, limit);
      return text({ ...p, items: p.items.map(brief) });
    });

  server.tool("get_skill", "Get a skill's full SKILL.md content (fetched live from its source repo) plus reference link. Use the id from list/search.",
    { id: z.string(), project: z.string().optional().describe("Project path; defaults to the server's working directory") },
    async ({ id, project }) => {
      const s = loadSkills().skills.find(x => x.id === id) || loadSkills().skills.find(x => x.name === id);
      if (!s) return text(`No skill with id/name "${id}". Use search_skills.`);
      recordUse(s.id, project);
      let body = "";
      try { const r = await fetch(s.raw); body = r.ok ? await r.text() : `(could not fetch: HTTP ${r.status})`; } catch (e) { body = `(could not fetch: ${e.message})`; }
      return text({ ...brief(s), raw: s.raw, content: body });
    });

  server.tool("list_resources", "List top repositories of MCP servers, agents, workflows and skill directories. kind: mcp-server | agent | workflow | skill-list.",
    { kind: z.string().optional(), category: z.string().optional(), query: z.string().optional() },
    async ({ kind, category, query }) => {
      let list = loadResources().resources;
      if (kind) list = list.filter(r => r.kind === kind);
      if (category) list = list.filter(r => r.category.toLowerCase().includes(category.toLowerCase()));
      if (query) list = list.filter(r => (r.name + r.description + r.repo).toLowerCase().includes(query.toLowerCase()));
      return text({ total: list.length, items: list });
    });


  server.tool("list_recent_skills", "Skills last used in this project (most recent first). Tracked whenever get_skill is called.",
    { project: z.string().optional(), limit: z.number().int().min(1).max(20).default(5) },
    async ({ project, limit }) => text({ project: project || currentProject(), skills: recentSkills(project, limit) }));

  const fetchSkill = async s => {
    try { const r = await fetch(s.raw); return r.ok ? await r.text() : `(could not fetch: HTTP ${r.status})`; } catch (e) { return `(could not fetch: ${e.message})`; }
  };

  // ---- Prompts ----
  server.prompt("load-project-skills",
    "Default prompt: loads the skills last used in this project so you don't have to search again.",
    { project: z.string().optional().describe("Project path (defaults to current project)"), limit: z.string().optional().describe("How many skills, default 5") },
    async ({ project, limit }) => {
      const proj = project || currentProject();
      const recent = recentSkills(proj, Number(limit) || 5);
      const all = loadSkills().skills;
      const found = recent.map(r => all.find(s => s.id === r.id)).filter(Boolean);
      if (!found.length) return { messages: [{ role: "user", content: { type: "text", text: `No skills have been used in project ${proj} yet. Use the skill-by-farooq tools list_categories / search_skills to find skills for my task, then get_skill to load the best match.` } }] };
      const bodies = await Promise.all(found.map(async s => `## Skill: ${s.name} (${s.id})\nSource: ${s.url}\n\n${await fetchSkill(s)}`));
      return { messages: [{ role: "user", content: { type: "text", text: `Project: ${proj}\nThese skills were last used in this project. Follow them where relevant to my requests.\n\n${bodies.join("\n\n---\n\n")}` } }] };
    });

  server.prompt("find-skill", "Find the best skill for a task using the catalog.",
    { task: z.string().describe("What you want to do") },
    ({ task }) => ({ messages: [{ role: "user", content: { type: "text", text: `Use the skill-by-farooq MCP tools to find the best skills for this task: ${task}\n1. search_skills with relevant keywords (and list_categories/list_functionalities if unsure).\n2. get_skill for the top match and follow it.\n3. Mention alternatives with their links.` } }] }));

  server.prompt("browse-resources", "Browse top MCP servers, agents and workflows repos.",
    { kind: z.string().optional().describe("mcp-server | agent | workflow | skill-list") },
    ({ kind }) => ({ messages: [{ role: "user", content: { type: "text", text: `Call list_resources${kind ? ` with kind="${kind}"` : ""} from skill-by-farooq and summarize the options grouped by category.` } }] }));

  server.tool("catalog_info", "Catalog size, sources and generation date.", {}, async () => {
    const s = loadSkills(), r = loadResources();
    return text({ skills: s.count, resources: r.count, generatedAt: s.generatedAt, sources: s.repoStats });
  });

  await server.connect(new StdioServerTransport());
}

if (process.argv[1] && /server\.js$/.test(process.argv[1])) startServer();
