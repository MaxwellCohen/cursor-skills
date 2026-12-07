import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = path.join(repoRoot, ".github/workflows/ci.yml");

test("CI workflow runs test, validate, and catalog check", () => {
  assert.ok(fs.existsSync(workflowPath), "missing .github/workflows/ci.yml");
  const yaml = fs.readFileSync(workflowPath, "utf8");
  assert.match(yaml, /npm test/);
  assert.match(yaml, /npm run validate/);
  assert.match(yaml, /npm run catalog -- --check-readme/);
  assert.match(yaml, /node-version:\s*"20"/);
});
