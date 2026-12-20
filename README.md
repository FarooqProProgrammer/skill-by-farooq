# Skill by Farooq

One MCP server that lists **2,400+ agent skills** (plus top MCP-server, agent and workflow repos) by **category** and **functionality**, so your agent never has to hunt for a skill.

## What's inside

| Path | What |
|---|---|
| `mcp-server/` | The MCP server + CLI/installer (Node.js) |
| `catalog/skills.json` | Every skill found in 20 public skill repos, with category, functionality and a link to the source |
| `catalog/resources.json` | 51 top repos: MCP servers, agents, workflows, skill directories |
| `stock-trade-pakistan/` | A skill of my own: PSX stock ideas with news, probabilities and Buy/Hold/Sell advice |

## MCP tools

`list_categories`, `list_functionalities`, `list_skills`, `search_skills`, `get_skill` (live SKILL.md + link), `list_resources` (kinds: `mcp-server`, `agent`, `workflow`, `skill-list`), `list_recent_skills`, `catalog_info`.

## MCP prompts

- **`load-project-skills`** (default) – loads the skills last used in *this project*. Usage is recorded whenever `get_skill` is called and stored per project in `~/.skill-by-farooq/usage.json`.
- `find-skill` – find the best skill for a task.
- `browse-resources` – browse MCP servers / agents / workflows.

## Install

```bash
cd mcp-server && npm install
node src/cli.js install      # copies catalog to ~/.skill-by-farooq and registers with Claude Code
```

Or build a standalone executable (`npm run build:exe`; outputs in `mcp-server/dist/`). Run it:

- **First run** → menu offers *Install*.
- **Run again later** → menu offers *Update* (new program version + latest catalog from GitHub) or *Uninstall* — never a plain reinstall. `install` on an installed machine redirects to `update`.

CLI: `skill-by-farooq [install|update|uninstall|status|serve]`.

## Refresh the catalog

```bash
cd mcp-server && npm run sync          # re-crawl sources.json
node scripts/build-resources.js        # rebuild resources.json
```

Add more repos to `mcp-server/sources.json`. Categories are assigned by keyword rules (`src/categorize.js`), so a few skills may land in a rough category.

The stock probabilities and advice are estimates, not guarantees; prices can fall.
