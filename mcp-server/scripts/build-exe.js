#!/usr/bin/env node
// Bundles the CLI with esbuild and packages it into standalone executables with pkg.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
rmSync(join(root, "dist"), { recursive: true, force: true });
mkdirSync(join(root, "dist"), { recursive: true });
cpSync(join(root, "..", "catalog"), join(root, "catalog-bundled"), { recursive: true });
run("npx", ["esbuild", "src/cli.js", "--bundle", "--platform=node", "--format=cjs", "--target=node20", "--outfile=dist/cli.cjs", "--log-level=error"]);
const targets = process.argv[2] || "node20-win-x64,node20-linux-x64,node20-macos-arm64";
run("npx", ["@yao-pkg/pkg", "dist/cli.cjs", "--targets", targets, "--out-path", "dist", "--config", "pkg.json"]);
