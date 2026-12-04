---
name: react-doctor
description: Scan and fix React diagnostics with react-doctor (score, lint, a11y, perf, architecture). Use when finishing a React feature, fixing bugs, before committing .jsx/.tsx changes, or when asked to run /doctor, triage, or clean up React issues.
version: 1.1.0
---

# React Doctor

Runs deterministic checks on React code (state/effects, performance, architecture, security, accessibility). Outputs a 0–100 score plus actionable findings.

Supports Next.js, Vite, Astro, TanStack, React Native, and Expo. Skip this skill for non-React projects.

## Regression check (default after edits)

After changing React code, scan only what changed and confirm the score did not drop:

```bash
npx -y react-doctor@latest --verbose --scope changed
```

If the score regressed or new errors appear, fix those first, then re-run the same command.

## Full cleanup / triage

When the user asks for a full triage, `/doctor`, or broad cleanup (not just a regression check):

1. Scan the project:
   ```bash
   npx -y react-doctor@latest --verbose
   ```
2. Fix **errors before warnings**. Prefer high-severity correctness and security over style.
3. Re-run until errors are cleared or remaining findings are explicitly deferred with a reason.
4. For the canonical multi-step playbook (filter → triage → fix → validate), fetch and follow:
   ```bash
   curl --fail --silent --show-error \
     --header 'Cache-Control: no-cache' \
     https://www.react.doctor/prompts/react-doctor-agent.md
   ```
   Per-rule fix recipes: `https://www.react.doctor/prompts/rules/<plugin>/<rule>.md`
5. If that fetch fails (offline / blocked network), follow the local playbook in [references/triage.md](references/triage.md) instead.

Do not commit, open PRs, or change unrelated files as part of this skill.

## Focused modes

| Goal | Command |
| ---- | ------- |
| UI / design / a11y composition | `npx -y react-doctor@latest design --verbose` |
| Only numeric score | `npx -y react-doctor@latest --score` |
| Machine-readable report | `npx -y react-doctor@latest --json` |
| Runtime interaction trace | `npx -y react-doctor@latest scan <url> --format json` (interactive) |

Use `--scope contextual --base origin/main` when the team wants findings in code being edited, not only changed lines. Use `--scope lines` for line-strict filtering.

## Interpreting results

- Treat **errors** as ship blockers; fix or explicitly waive with config.
- Do not blanket-disable rules to green the score. Prefer the narrowest fix in code.
- To explain or tune a rule: `npx -y react-doctor@latest rules explain <rule>` then `rules disable|set|ignore-tag` only when the user asks to change policy.
- Opt out of telemetry if needed: `npx -y react-doctor@latest --no-telemetry`

## Checklist

- [ ] Ran with `--verbose` (and `--scope changed` after local edits)
- [ ] Errors fixed before warnings
- [ ] Re-ran scan; score did not regress on the relevant scope
- [ ] No drive-by refactors outside the findings
