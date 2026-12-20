#!/usr/bin/env node
// Builds ../catalog/resources.json from the verified curated list (MCP servers, agents, workflows, skill lists).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const src = JSON.parse(readFileSync(join(here, "..", "resources.verified.json"), "utf8"));
const resources = src.map(([kind, repo, description, category]) => ({
  id: `${kind}:${repo}`, kind, name: repo.split("/")[1], repo, description, category,
  url: `https://github.com/${repo}`
}));
writeFileSync(join(here, "..", "..", "catalog", "resources.json"), JSON.stringify({ generatedAt: new Date().toISOString(), count: resources.length, resources }, null, 1));
console.log(`Wrote ${resources.length} resources`);
