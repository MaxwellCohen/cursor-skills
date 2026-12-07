#!/usr/bin/env node
/**
 * Scaffold a new skill package in this repo.
 * Usage:
 *   node scripts/new-skill.mjs <name> --description "What it does. Use when ..."
 *   node scripts/new-skill.mjs <name> --description "..." --examples --dry-run
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { NAME_RE, isPathInside, validateSkillDirectory } from "./validate-skills.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESERVED_NAMES = new Set(["scripts", "node_modules", ".github", ".git"]);

/**
 * @param {string[]} argv
 */
export function parseNewSkillArgs(argv) {
  /** @type {{ name: string | null, description: string | null, examples: boolean, dryRun: boolean, root: string | null }} */
  const opts = {
    name: null,
    description: null,
    examples: false,
    dryRun: false,
    root: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--examples") {
      opts.examples = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--description" || arg === "-d") {
      const value = argv[++i];
      if (!value) throw new Error("--description requires a value");
      opts.description = value;
    } else if (arg.startsWith("--description=")) {
      opts.description = arg.slice("--description=".length);
    } else if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new Error("--root requires a value");
      opts.root = value;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (!opts.name) {
      opts.name = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }

  return opts;
}

/**
 * @param {string} value
 */
export function yamlDoubleQuoted(value) {
  return `"${String(value)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\t/g, "\\t")}"`;
}

/**
 * @param {{ name: string, description: string, title?: string }} input
 */
export function renderSkillMarkdown({ name, description, title }) {
  const heading = title ?? name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  return `---
name: ${name}
description: ${yamlDoubleQuoted(description)}
---

# ${heading}

## When to use

${description}

## Workflow

1. Confirm the task matches this skill.
2. Follow the steps below for the project’s stack and conventions.
3. Prefer the smallest change that satisfies the user.

## Checklist

- [ ] Outcome matches the user request
- [ ] Changes stay in scope
`;
}

/**
 * @param {string} name
 */
export function renderExamplesMarkdown(name) {
  return `# ${name} examples

Add concrete before/after or copy-paste snippets the agent can follow.
`;
}

/**
 * @param {{
 *   root: string,
 *   name: string,
 *   description: string,
 *   examples?: boolean,
 *   dryRun?: boolean,
 * }} options
 */
export function createSkill(options) {
  const { root, name, description, examples = false, dryRun = false } = options;

  if (!NAME_RE.test(name)) {
    throw new Error(
      `invalid skill name "${name}": use lowercase letters, numbers, and single hyphens`,
    );
  }
  if (RESERVED_NAMES.has(name)) {
    throw new Error(`skill name "${name}" is reserved`);
  }
  if (!description?.trim()) {
    throw new Error("description is required");
  }
  if (/[\r\n]/.test(description)) {
    throw new Error("description must be a single line");
  }
  if (description.length > 1024) {
    throw new Error("description exceeds 1024 characters");
  }
  if (!/\bwhen\b/i.test(description)) {
    throw new Error('description should include trigger guidance (e.g. "Use when ...")');
  }

  const skillDir = path.resolve(root, name);
  if (!isPathInside(root, skillDir) || path.basename(skillDir) !== name) {
    throw new Error("skill path escapes repository root");
  }
  if (fs.existsSync(skillDir)) {
    throw new Error(`skill already exists: ${name}`);
  }

  const files = {
    "SKILL.md": renderSkillMarkdown({ name, description }),
  };
  if (examples) {
    files["examples.md"] = renderExamplesMarkdown(name);
    files["SKILL.md"] = files["SKILL.md"].replace(
      "## Checklist",
      `See [examples.md](examples.md).\n\n## Checklist`,
    );
  }

  if (!dryRun) {
    fs.mkdirSync(skillDir, { recursive: false });
    for (const [fileName, contents] of Object.entries(files)) {
      fs.writeFileSync(path.join(skillDir, fileName), contents, {
        encoding: "utf8",
        flag: "wx",
      });
    }
    const errors = validateSkillDirectory(skillDir, name);
    if (errors.length) {
      fs.rmSync(skillDir, { recursive: true, force: true });
      throw new Error(`scaffolded skill failed validation:\n${errors.join("\n")}`);
    }
  }

  return { skillDir, files: Object.keys(files) };
}

function main() {
  const opts = parseNewSkillArgs(process.argv.slice(2));
  if (!opts.name || !opts.description) {
    console.error(
      "Usage: node scripts/new-skill.mjs <name> --description \"... Use when ...\" [--examples] [--dry-run]",
    );
    process.exitCode = 1;
    return;
  }

  const root = path.resolve(opts.root ?? path.join(__dirname, ".."));
  const result = createSkill({
    root,
    name: opts.name,
    description: opts.description,
    examples: opts.examples,
    dryRun: opts.dryRun,
  });

  const prefix = opts.dryRun ? "Dry run" : "Created";
  console.log(`${prefix}: ${path.relative(root, result.skillDir) || result.skillDir}`);
  for (const file of result.files) {
    console.log(`  - ${file}`);
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}
