#!/usr/bin/env node
/**
 * List skills in this repo for humans and agents.
 * Usage:
 *   node scripts/catalog-skills.mjs [--format=markdown|json|text] [repoRoot]
 *   node scripts/catalog-skills.mjs --check-readme [repoRoot]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { listSkillPackages } from "./validate-skills.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * @param {import("./validate-skills.mjs").SkillPackage[] | ReturnType<typeof listSkillPackages>} skills
 */
export function formatCatalogMarkdown(skills) {
  const lines = [
    "| Skill | Description |",
    "| ----- | ----------- |",
  ];
  for (const skill of skills) {
    const dirName = path.basename(skill.dir);
    const desc = skill.description.replace(/\|/g, "\\|");
    lines.push(`| [\`${dirName}\`](./${dirName}/SKILL.md) | ${desc} |`);
  }
  return `${lines.join("\n")}\n`;
}

/**
 * @param {ReturnType<typeof listSkillPackages>} skills
 */
export function formatCatalogText(skills) {
  return skills
    .map((s) => `${s.name}\t${s.description}`)
    .join("\n")
    .concat("\n");
}

/**
 * @param {string} readme
 * @param {ReturnType<typeof listSkillPackages>} skills
 * @returns {string[]}
 */
export function findReadmeCatalogGaps(readme, skills) {
  /** @type {string[]} */
  const missing = [];
  for (const skill of skills) {
    const dirName = path.basename(skill.dir);
    const link = `](./${dirName}/SKILL.md)`;
    if (!readme.includes(link)) {
      missing.push(dirName);
    }
  }
  return missing;
}

/**
 * README rows that no longer match `npm run catalog` output: changed
 * descriptions, or rows for skills that were removed.
 * @param {string} readme
 * @param {ReturnType<typeof listSkillPackages>} skills
 * @returns {string[]}
 */
export function findReadmeCatalogDrift(readme, skills) {
  const readmeLines = new Set(readme.split(/\r?\n/).map((l) => l.trim()));
  const names = new Set(skills.map((s) => path.basename(s.dir)));
  /** @type {string[]} */
  const drift = [];

  const rows = formatCatalogMarkdown(skills).trimEnd().split("\n").slice(2);
  skills.forEach((skill, i) => {
    const dirName = path.basename(skill.dir);
    if (
      readme.includes(`](./${dirName}/SKILL.md)`) &&
      !readmeLines.has(rows[i])
    ) {
      drift.push(`${dirName} (description out of date)`);
    }
  });

  for (const match of readme.matchAll(/\]\(\.\/([^/)]+)\/SKILL\.md\)/g)) {
    if (!names.has(match[1])) {
      drift.push(`${match[1]} (no such skill)`);
    }
  }
  return drift;
}

function parseArgs(argv) {
  /** @type {{ format: "markdown" | "json" | "text", checkReadme: boolean, root: string | null }} */
  const opts = { format: "markdown", checkReadme: false, root: null };
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    if (arg === "--format") {
      arg = `--format=${argv[++i] ?? ""}`;
    }
    if (arg === "--check-readme") {
      opts.checkReadme = true;
    } else if (arg === "--format=json" || arg === "--json") {
      opts.format = "json";
    } else if (arg === "--format=text" || arg === "--text") {
      opts.format = "text";
    } else if (arg === "--format=markdown" || arg === "--markdown") {
      opts.format = "markdown";
    } else if (arg.startsWith("--format=")) {
      const value = arg.slice("--format=".length);
      if (value !== "markdown" && value !== "json" && value !== "text") {
        throw new Error(`unsupported format: ${value}`);
      }
      opts.format = value;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      opts.root = arg;
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const root = path.resolve(opts.root ?? path.join(__dirname, ".."));
  const skills = listSkillPackages(root);

  if (opts.checkReadme) {
    const readmePath = path.join(root, "README.md");
    if (!fs.existsSync(readmePath)) {
      console.error("README.md missing");
      process.exitCode = 1;
      return;
    }
    const readme = fs.readFileSync(readmePath, "utf8");
    const gaps = findReadmeCatalogGaps(readme, skills);
    if (gaps.length) {
      console.error(
        `README.md is missing skill entries: ${gaps.join(", ")}`,
      );
      process.exitCode = 1;
      return;
    }
    const drift = findReadmeCatalogDrift(readme, skills);
    if (drift.length) {
      console.error(
        `README.md skill table is out of date (run \`npm run catalog\`): ${drift.join(", ")}`,
      );
      process.exitCode = 1;
      return;
    }
    console.log(`OK: README.md lists ${skills.length} skill(s)`);
    return;
  }

  if (opts.format === "json") {
    process.stdout.write(
      `${JSON.stringify(
        skills.map(({ name, description, version }) => ({
          name,
          description,
          version,
        })),
        null,
        2,
      )}\n`,
    );
    return;
  }

  if (opts.format === "text") {
    process.stdout.write(formatCatalogText(skills));
    return;
  }

  process.stdout.write(formatCatalogMarkdown(skills));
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
