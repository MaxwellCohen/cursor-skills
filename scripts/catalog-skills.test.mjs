import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  findReadmeCatalogGaps,
  formatCatalogMarkdown,
  formatCatalogText,
} from "./catalog-skills.mjs";
import { listSkillPackages } from "./validate-skills.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogScript = path.join(repoRoot, "scripts/catalog-skills.mjs");

test("formatCatalogMarkdown includes every skill name", () => {
  const skills = listSkillPackages(repoRoot);
  const md = formatCatalogMarkdown(skills);
  for (const skill of skills) {
    assert.match(md, new RegExp(`\\b${skill.name}\\b`));
    assert.match(md, /\| Skill \| Description \|/);
  }
});

test("formatCatalogText is tab-separated rows", () => {
  const skills = [
    {
      name: "a",
      description: "Alpha. Use when a.",
      version: null,
      dir: "/tmp/a",
      skillPath: "/tmp/a/SKILL.md",
    },
  ];
  assert.equal(formatCatalogText(skills), "a\tAlpha. Use when a.\n");
});

test("findReadmeCatalogGaps reports missing skill links", () => {
  const skills = listSkillPackages(repoRoot);
  assert.deepEqual(
    findReadmeCatalogGaps("mentions write-tests but has no links", skills),
    skills.map((s) => path.basename(s.dir)),
  );
  const readme = fs.readFileSync(path.join(repoRoot, "README.md"), "utf8");
  assert.deepEqual(findReadmeCatalogGaps(readme, skills), []);
});

test("catalog CLI --format json is valid JSON listing skills", () => {
  const result = spawnSync(process.execPath, [catalogScript, "--format=json"], {
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.ok(Array.isArray(parsed));
  assert.ok(parsed.length >= 5);
  assert.ok(parsed.every((s) => s.name && s.description));
});

test("catalog CLI --check-readme passes for this repo", () => {
  const result = spawnSync(
    process.execPath,
    [catalogScript, "--check-readme"],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(result.stdout, /OK: README\.md lists/);
});
