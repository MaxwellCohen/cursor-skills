#!/usr/bin/env node
/**
 * Validate Cursor skill packages in this repo.
 * Usage: node scripts/validate-skills.mjs [repoRoot]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const LOCAL_LINK_RE = /\[([^\]]*)\]\(([^)]+)\)/g;

/**
 * @param {string} raw
 * @returns {{ attributes: Record<string, string>, body: string }}
 */
export function parseFrontmatter(raw) {
  const match = raw.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error("missing YAML frontmatter delimited by ---");
  }

  /** @type {Record<string, string>} */
  const attributes = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const idx = line.indexOf(":");
    if (idx === -1) {
      throw new Error(`invalid frontmatter line: ${line}`);
    }
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    attributes[key] = value;
  }

  return { attributes, body: match[2] };
}

/**
 * @param {string} body
 * @returns {string[]}
 */
export function extractLocalReferences(body) {
  const refs = [];
  for (const match of body.matchAll(LOCAL_LINK_RE)) {
    const target = match[2].trim();
    if (
      !target ||
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("mailto:") ||
      target.startsWith("#")
    ) {
      continue;
    }
    refs.push(target.split("#")[0]);
  }

  return refs;
}

/**
 * @param {string} skillDir
 * @param {string} dirName
 * @returns {string[]}
 */
export function validateSkillDirectory(skillDir, dirName) {
  const errors = [];
  const skillPath = path.join(skillDir, "SKILL.md");

  if (!fs.existsSync(skillPath)) {
    return [`${dirName}: missing SKILL.md`];
  }

  const raw = fs.readFileSync(skillPath, "utf8");
  let attributes;
  let body;
  try {
    ({ attributes, body } = parseFrontmatter(raw));
  } catch (err) {
    return [`${dirName}: ${err instanceof Error ? err.message : String(err)}`];
  }

  if (!attributes.name) {
    errors.push(`${dirName}: frontmatter missing name`);
  } else if (!NAME_RE.test(attributes.name)) {
    errors.push(
      `${dirName}: name "${attributes.name}" must be lowercase letters, numbers, and hyphens`,
    );
  } else if (attributes.name !== dirName) {
    errors.push(
      `${dirName}: name "${attributes.name}" must match directory name`,
    );
  }

  if (!attributes.description || !attributes.description.trim()) {
    errors.push(`${dirName}: frontmatter missing description`);
  } else {
    if (attributes.description.length > 1024) {
      errors.push(`${dirName}: description exceeds 1024 characters`);
    }
    const desc = attributes.description.toLowerCase();
    if (!desc.includes("use when") && !/\bwhen\b/.test(desc)) {
      errors.push(
        `${dirName}: description should include trigger guidance (e.g. "Use when ...")`,
      );
    }
  }

  if (attributes.license) {
    const licenseFile = attributes.license.match(
      /(?:Complete terms in\s+)?(\S+\.txt|\S+\.md)/i,
    );
    if (licenseFile) {
      const licensePath = path.join(skillDir, licenseFile[1]);
      if (!fs.existsSync(licensePath)) {
        errors.push(
          `${dirName}: license references missing file ${licenseFile[1]}`,
        );
      }
    }
  }

  if (!body.trim()) {
    errors.push(`${dirName}: SKILL.md body is empty`);
  }

  for (const ref of extractLocalReferences(body)) {
    const resolved = path.resolve(skillDir, ref);
    if (!resolved.startsWith(path.resolve(skillDir))) {
      errors.push(`${dirName}: local link escapes skill directory: ${ref}`);
      continue;
    }
    if (!fs.existsSync(resolved)) {
      errors.push(`${dirName}: broken local link ${ref}`);
    }
  }

  return errors;
}

/**
 * @param {string} root
 * @returns {{ skills: string[], errors: string[] }}
 */
export function validateRepo(root) {
  const entries = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((name) => !name.startsWith(".") && name !== "node_modules" && name !== "scripts")
    .sort();

  /** @type {string[]} */
  const skills = [];
  /** @type {string[]} */
  const errors = [];

  for (const name of entries) {
    const skillMd = path.join(root, name, "SKILL.md");
    if (!fs.existsSync(skillMd)) continue;
    skills.push(name);
    errors.push(...validateSkillDirectory(path.join(root, name), name));
  }

  if (skills.length === 0) {
    errors.push("no skill directories with SKILL.md found");
  }

  return { skills, errors };
}

function main() {
  const root = path.resolve(process.argv[2] ?? path.join(__dirname, ".."));
  const { skills, errors } = validateRepo(root);

  if (errors.length) {
    console.error(`Skill validation failed (${errors.length}):`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log(`OK: ${skills.length} skill(s) validated (${skills.join(", ")})`);
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main();
}
