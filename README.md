# Cursor skills

Agent skills for Cursor (and compatible coding agents). Each directory is a skill package with a `SKILL.md` the agent loads when the task matches its description.

## Skills

| Skill | Description |
| ----- | ----------- |
| [`clean-code`](./clean-code/SKILL.md) | Refactor and implement code with an emphasis on DRY principles, small focused functions, clear naming, and files with one clear purpose. Use when making code changes, implementing features, refactoring, cleanup, or reviewing maintainability. |
| [`frontend-design`](./frontend-design/SKILL.md) | Create distinctive, production-grade frontend interfaces with high design quality while keeping accessibility and existing design systems intact. Use when the user asks to build web components, pages, landing screens, or application UI. |
| [`react-a11y`](./react-a11y/SKILL.md) | Audit and fix React UI accessibility: semantics, keyboard, focus, names, contrast, and live regions. Use when building or reviewing interactive UI, forms, dialogs, or when asked about a11y or WCAG. |
| [`react-doctor`](./react-doctor/SKILL.md) | Scan and fix React diagnostics with react-doctor (score, lint, a11y, perf, architecture). Use when finishing a React feature, fixing bugs, before committing .jsx/.tsx changes, or when asked to run /doctor, triage, or clean up React issues. |
| [`react-expert`](./react-expert/SKILL.md) | Writes performant React code and refactors inefficient patterns. Use whenever editing or creating .jsx or .tsx files, implementing React components, optimizing slow UIs, or fixing re-render issues. |
| [`write-tests`](./write-tests/SKILL.md) | Fast Vitest component tests (~60ms target) with snapshots, scoped queries, mocked heavy deps, fake timers, and deterministic async. Use when writing or adding React component tests with Vitest and Testing Library. |

Refresh this table from the repo anytime:

```bash
npm run catalog
```

Machine-readable listing:

```bash
npm run catalog -- --format=json
```

## Use in Cursor

Copy or symlink a skill directory into your personal skills folder (for example `~/.cursor/skills/<name>`) or into a project’s `.cursor/skills/`. Cursor surfaces each skill’s `description` so the agent can load the matching `SKILL.md`.

## Maintain

Requires Node 20+.

```bash
npm test              # unit + CLI smoke tests
npm run validate      # structural checks for every skill
npm run catalog -- --check-readme   # README table matches every skill
npm run new-skill -- <name> --description "What it does. Use when ..." [--examples]
```

CI runs `npm test`, `npm run validate`, and README catalog sync on pulls and pushes to the default branch.

No publishable package version is bumped here; this repo is a skill collection, not an npm library.
