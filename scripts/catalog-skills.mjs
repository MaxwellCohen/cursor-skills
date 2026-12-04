#!/usr/bin/env node
/**
 * List skills in this repo for humans and agents.
 * Usage:
 *   node scripts/catalog-skills.mjs [--format markdown|json|text] [repoRoot]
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

function parseArgs(argv) {
  /** @type {{ format: "markdown" | "json" | "text", checkReadme: boolean, root: string | null }} */
  const opts = { format: "markdown", checkReadme: false, root: null };
  for (const arg of argv) {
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
    const gaps = findReadmeCatalogGaps(
      fs.readFileSync(readmePath, "utf8"),
      skills,
    );
    if (gaps.length) {
      console.error(
        `README.md is missing skill entries: ${gaps.join(", ")}`,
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
