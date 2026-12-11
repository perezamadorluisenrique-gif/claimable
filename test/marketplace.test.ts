import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, describe, it } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const out = mkdtempSync(join(tmpdir(), "claimable-bot-repo-"));
after(() => rmSync(out, { recursive: true, force: true }));

// Feather icons the Marketplace accepts, and its colours (only the ones we use are checked by name).
const COLORS = ["white", "yellow", "blue", "green", "orange", "red", "purple", "gray-dark"];

function field(yml: string, key: string): string {
  return (yml.match(new RegExp(`^${key}:\\s*"?(.+?)"?\\s*$`, "m")) ?? [])[1] ?? "";
}

describe("Marketplace listing, audit action (root)", () => {
  const yml = readFileSync(join(ROOT, "action.yml"), "utf8");
  it("has name, description under 125 chars, author and branding", () => {
    assert.ok(field(yml, "name"));
    assert.ok(field(yml, "description").length > 0 && field(yml, "description").length <= 125);
    assert.ok(field(yml, "author"));
    assert.ok(COLORS.includes(yml.match(/color:\s*(\S+)/)?.[1] ?? ""));
    assert.ok(yml.match(/icon:\s*(\S+)/)?.[1]);
  });
});

describe("Marketplace listing, bot repository", () => {
  it("builds with the bot's files and a root action.yml", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/build-bot-repo.js"), out], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    for (const f of ["action.yml", "README.md", "LICENSE", "package.json", "bot/main.ts", "src/bot/decide.ts", "src/github.ts"]) {
      assert.ok(existsSync(join(out, f)), f);
    }
  });
  it("keeps the listing fields and points at its own entry", () => {
    const yml = readFileSync(join(out, "action.yml"), "utf8");
    assert.ok(field(yml, "name") && field(yml, "author"));
    assert.ok(field(yml, "description").length <= 125, "description over 125 characters");
    assert.ok(COLORS.includes(yml.match(/color:\s*(\S+)/)?.[1] ?? ""));
    assert.ok(yml.includes('"$GITHUB_ACTION_PATH/bot/main.ts"'));
    assert.ok(existsSync(join(out, "bot/main.ts")));
  });
  it("README uses the new repository and no stale path or claude link", () => {
    const md = readFileSync(join(out, "README.md"), "utf8");
    assert.ok(md.includes("perezamadorluisenrique-gif/claimable-bot@v1"));
    assert.ok(!md.includes("claimable/bot@"));
    assert.ok(!/claude\.ai/.test(md));
  });
  it("the copied bot runs from the new layout (dry run, no network)", () => {
    const r = spawnSync(process.execPath, [join(out, "bot/main.ts")], { encoding: "utf8", env: { PATH: process.env.PATH ?? "", INPUT_DRY_RUN: "true" } });
    // No event payload: it must fail on that, not on a missing import.
    assert.ok(!/ERR_MODULE_NOT_FOUND|Cannot find module/.test(r.stderr), r.stderr);
  });
});
