import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  extractLocalReferences,
  isPathInside,
  listSkillPackages,
  parseFrontmatter,
  validateRepo,
  validateSkillDirectory,
} from "./validate-skills.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("parseFrontmatter reads name and description", () => {
  const { attributes, body } = parseFrontmatter(`---
name: demo-skill
description: Does a thing. Use when testing.
---

# Demo

Body here.
`);
  assert.equal(attributes.name, "demo-skill");
  assert.equal(attributes.description, "Does a thing. Use when testing.");
  assert.match(body, /Body here/);
});

test("extractLocalReferences ignores urls and anchors", () => {
  const refs = extractLocalReferences(`
See [examples](examples.md) and [docs](https://example.com) and [here](#anchor).
Also [nested](./refs/guide.md#section).
`);
  assert.deepEqual(refs, ["examples.md", "./refs/guide.md"]);
});

test("validateSkillDirectory accepts a well-formed skill", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "skill-ok-"));
  const skillRoot = path.join(parent, "tmp-skill");
  fs.mkdirSync(skillRoot);
  fs.writeFileSync(
    path.join(skillRoot, "SKILL.md"),
    `---
name: tmp-skill
description: Validates well. Use when checking fixtures.
---

# Tmp

See [examples.md](examples.md).
`,
  );
  fs.writeFileSync(path.join(skillRoot, "examples.md"), "# examples\n");

  assert.deepEqual(validateSkillDirectory(skillRoot, "tmp-skill"), []);
});

test("validateSkillDirectory reports missing local links and license files", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "skill-bad-"));
  const skillRoot = path.join(parent, "broken-skill");
  fs.mkdirSync(skillRoot);
  fs.writeFileSync(
    path.join(skillRoot, "SKILL.md"),
    `---
name: broken-skill
description: Broken on purpose. Use when testing failures.
license: Complete terms in LICENSE.txt
---

# Broken

See [missing](missing.md).
`,
  );

  const errors = validateSkillDirectory(skillRoot, "broken-skill");
  assert.ok(errors.some((e) => e.includes("LICENSE.txt")));
  assert.ok(errors.some((e) => e.includes("missing.md")));
});

test("validateRepo passes for this repository", () => {
  const { skills, errors } = validateRepo(repoRoot);
  assert.ok(skills.length >= 5, `expected skills, got ${skills.join(",")}`);
  assert.deepEqual(errors, []);
});

test("listSkillPackages returns descriptions for every skill", () => {
  const packages = listSkillPackages(repoRoot);
  assert.ok(packages.length >= 5);
  for (const pkg of packages) {
    assert.ok(pkg.description.includes("when") || /use when/i.test(pkg.description));
    assert.equal(pkg.name, path.basename(pkg.dir));
  }
});

test("isPathInside rejects sibling prefix escapes", () => {
  const parent = path.join(os.tmpdir(), "skill-root");
  assert.equal(isPathInside(parent, path.join(parent, "examples.md")), true);
  assert.equal(isPathInside(parent, `${parent}-evil/secret`), false);
  assert.equal(isPathInside(parent, path.join(parent, "..", "outside")), false);
});

test("isPathInside allows names that merely start with dots", () => {
  const parent = path.join(os.tmpdir(), "skill-root");
  assert.equal(isPathInside(parent, path.join(parent, "..notes.md")), true);
  assert.equal(isPathInside(parent, path.dirname(parent)), false);
});

test("parseFrontmatter rejects unquoted values real YAML cannot parse", () => {
  const wrap = (description) =>
    `---\nname: x\ndescription: ${description}\n---\n\nBody\n`;
  assert.throws(
    () => parseFrontmatter(wrap("Fix a11y: names. Use when asked.")),
    /must be quoted/,
  );
  assert.throws(
    () => parseFrontmatter(wrap("Fix things #fast. Use when asked.")),
    /must be quoted/,
  );
  assert.equal(
    parseFrontmatter(wrap('"Fix a11y: names. Use when asked."')).attributes
      .description,
    "Fix a11y: names. Use when asked.",
  );
  assert.equal(
    parseFrontmatter(wrap("See https://example.com/a#b. Use when asked."))
      .attributes.description,
    "See https://example.com/a#b. Use when asked.",
  );
});
