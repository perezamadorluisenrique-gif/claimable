#!/usr/bin/env node
/**
 * Builds the standalone repository for the claim bot's own GitHub Marketplace
 * listing. The Marketplace lists only an action.yml at the ROOT of a repository
 * (one listing per repository), so the bot in bot/ cannot be listed from here.
 *
 *   node scripts/build-bot-repo.js <output-dir>
 *
 * The output keeps the same layout as this repository (bot/main.ts imports
 * ../src/...), copies only the files the bot really imports, and runs on the
 * same Node type stripping as today. Nothing is rewritten in the code.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
export const BOT_REPO = "perezamadorluisenrique-gif/claimable-bot";

/** Every .ts file bot/main.ts reaches through relative imports. */
export function closure(entry = "bot/main.ts") {
  const seen = new Set();
  const visit = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const code = readFileSync(join(ROOT, rel), "utf8");
    for (const m of code.matchAll(/(?:from|import)\s+["'](\.[^"']+\.ts)["']/g)) {
      visit(join(dirname(rel), m[1]).split("\\").join("/"));
    }
  };
  visit(entry);
  return [...seen].sort();
}

export function botReadme() {
  const guide = readFileSync(join(ROOT, "docs/bot.md"), "utf8")
    .replaceAll("perezamadorluisenrique-gif/claimable/bot@v1", `${BOT_REPO}@v1`)
    .replace(/^# .*\n+/, "");
  return `# Claimable claim bot

Let contributors reserve a GitHub issue by commenting \`/claim\`. One short comment per issue, a reminder if it goes quiet, and nothing guessed. Runs in your repository with your repository's token: no server, no GitHub App, no secrets of ours.

Part of [Claimable](https://github.com/perezamadorluisenrique-gif/claimable), which also audits whether a "good first issue" is really free. Free in public repositories; in private ones it only reports what it would do.

${guide}
## Source

This repository is generated from \`bot/\` and \`src/\` in [claimable](https://github.com/perezamadorluisenrique-gif/claimable) (\`node scripts/build-bot-repo.js\`). Open issues and pull requests there.
`;
}

export function build(out) {
  rmSync(out, { recursive: true, force: true });
  const put = (rel, text) => {
    mkdirSync(dirname(join(out, rel)), { recursive: true });
    writeFileSync(join(out, rel), text);
  };
  for (const rel of closure()) {
    mkdirSync(dirname(join(out, rel)), { recursive: true });
    copyFileSync(join(ROOT, rel), join(out, rel));
  }
  // The root action.yml is bot/action.yml with the entry point under bot/.
  put("action.yml", readFileSync(join(ROOT, "bot/action.yml"), "utf8").replace('"$GITHUB_ACTION_PATH/main.ts"', '"$GITHUB_ACTION_PATH/bot/main.ts"'));
  put("package.json", JSON.stringify({ name: "claimable-bot", private: true, type: "module", license: "MIT" }, null, 2) + "\n");
  copyFileSync(join(ROOT, "LICENSE"), join(out, "LICENSE"));
  put("README.md", botReadme());
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const out = process.argv[2];
  if (!out) { console.error("usage: node scripts/build-bot-repo.js <output-dir>"); process.exit(2); }
  build(resolve(out));
  console.log(`built ${out}`);
}
