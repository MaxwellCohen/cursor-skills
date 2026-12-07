import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  createSkill,
  parseNewSkillArgs,
  renderSkillMarkdown,
  yamlDoubleQuoted,
} from "./new-skill.mjs";
import { parseFrontmatter, validateSkillDirectory } from "./validate-skills.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const newSkillScript = path.join(repoRoot, "scripts/new-skill.mjs");

test("parseNewSkillArgs reads name and description", () => {
  const opts = parseNewSkillArgs([
    "my-skill",
    "--description",
    "Helps. Use when needed.",
    "--examples",
  ]);
  assert.equal(opts.name, "my-skill");
  assert.equal(opts.description, "Helps. Use when needed.");
  assert.equal(opts.examples, true);
});

test("renderSkillMarkdown includes frontmatter name", () => {
  const md = renderSkillMarkdown({
    name: "demo-skill",
    description: "Demo. Use when demos.",
  });
  assert.match(md, /^---\nname: demo-skill\n/);
  assert.match(md, /# Demo Skill/);
});

test("yamlDoubleQuoted escapes quotes for safe frontmatter", () => {
  const description = 'Says "hello". Use when quoting.';
  const md = renderSkillMarkdown({
    name: "quote-skill",
    description,
  });
  const { attributes } = parseFrontmatter(md);
  assert.equal(attributes.description, description);
  assert.equal(yamlDoubleQuoted('a"b'), '"a\\"b"');
});

test("createSkill rejects multiline descriptions", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-nl-"));
  assert.throws(
    () =>
      createSkill({
        root,
        name: "newline-skill",
        description: "Line one.\nUse when broken.",
      }),
    /single line/,
  );
});

test("createSkill writes a valid package and rejects collisions", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-"));
  const result = createSkill({
    root,
    name: "fresh-skill",
    description: "Scaffolds things. Use when creating skills.",
    examples: true,
  });

  assert.ok(fs.existsSync(path.join(result.skillDir, "SKILL.md")));
  assert.ok(fs.existsSync(path.join(result.skillDir, "examples.md")));
  assert.deepEqual(validateSkillDirectory(result.skillDir, "fresh-skill"), []);

  assert.throws(
    () =>
      createSkill({
        root,
        name: "fresh-skill",
        description: "Scaffolds things. Use when creating skills.",
      }),
    /already exists/,
  );
});

test("createSkill rejects path traversal names", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-bad-"));
  assert.throws(
    () =>
      createSkill({
        root,
        name: "../escape",
        description: "Nope. Use when hacking.",
      }),
    /invalid skill name/,
  );
});

test("createSkill rejects reserved names", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-reserved-"));
  assert.throws(
    () =>
      createSkill({
        root,
        name: "scripts",
        description: "Nope. Use when colliding with tooling dirs.",
      }),
    /reserved/,
  );
});

test("new-skill CLI dry-run does not write files", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-cli-"));
  const result = spawnSync(
    process.execPath,
    [
      newSkillScript,
      "cli-skill",
      "--description",
      "CLI demo. Use when testing the scaffolder.",
      "--dry-run",
      "--root",
      root,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Dry run/);
  assert.equal(fs.existsSync(path.join(root, "cli-skill")), false);
});

test("new-skill CLI creates a skill under a temp root", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-cli-write-"));
  const result = spawnSync(
    process.execPath,
    [
      newSkillScript,
      "cli-write-skill",
      "--description",
      "CLI write demo. Use when verifying create.",
      "--examples",
      "--root",
      root,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Created/);
  assert.ok(fs.existsSync(path.join(root, "cli-write-skill", "SKILL.md")));
  assert.deepEqual(
    validateSkillDirectory(path.join(root, "cli-write-skill"), "cli-write-skill"),
    [],
  );
});

test("createSkill applies the validator's description rules before writing", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-desc-"));
  assert.throws(
    () =>
      createSkill({
        root,
        name: "whenever-skill",
        description: "Runs whenever.",
        dryRun: true,
      }),
    /trigger guidance/,
  );
  assert.throws(
    () =>
      createSkill({
        root,
        name: "long-skill",
        description: `Use when long. ${"x".repeat(1024)}`,
        dryRun: true,
      }),
    /1024/,
  );
});

test("createSkill round-trips descriptions with YAML-special characters", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "new-skill-yaml-"));
  const description = 'Fix a11y: "names" #1 with C:\\path. Use when asked.';
  const { skillDir } = createSkill({ root, name: "yaml-skill", description });
  const raw = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
  assert.equal(parseFrontmatter(raw).attributes.description, description);
  assert.deepEqual(validateSkillDirectory(skillDir, "yaml-skill"), []);
});
