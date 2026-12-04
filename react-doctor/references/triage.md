# React Doctor offline triage

Use this when the network playbook at `https://www.react.doctor/prompts/react-doctor-agent.md` is unavailable. Prefer the remote playbook when reachable — it stays current.

## Loop

```
scan → group by severity → fix errors → re-scan → warnings → re-scan → stop
```

1. **Scan**
   - Local edits / PR hygiene: `npx -y react-doctor@latest --verbose --scope changed`
   - Full cleanup: `npx -y react-doctor@latest --verbose`
   - Design/UI-only: `npx -y react-doctor@latest design --verbose`
   - Structured evidence: add `--json` (optionally write a report file if the CLI supports `--json-out`)
2. **Group findings** by severity, then by file. Ignore noise outside the user’s request unless it is an error on a file you already touch.
3. **Fix errors first** (correctness, security, broken a11y). Then high-impact performance. Defer pure style unless asked.
4. **One finding family at a time** — avoid drive-by refactors that muddy the diff.
5. **Re-scan the same scope** after each batch. Stop when errors are gone and remaining warnings are explicitly deferred with a one-line reason.
6. **Never** mass-disable rules to inflate the score. If the user asks to tune policy:
   ```bash
   npx -y react-doctor@latest rules explain <rule>
   npx -y react-doctor@latest rules set <rule> warn   # or disable / ignore-tag
   ```

## Scope cheat sheet

| Flag | Meaning |
| ---- | ------- |
| `--scope changed` (default for post-edit checks) | Findings introduced vs base branch |
| `--scope contextual` | Findings in edited functions/elements/files per rule ownership |
| `--scope lines` | Strictly on changed lines |
| (omit / full) | Whole project |

Pair contextual with `--base origin/main` (or the repo’s default branch) when comparing against mainline.

## Severity rubric

| Priority | Examples | Action |
| -------- | -------- | ------ |
| P0 | Security sinks, crashy effect/state bugs, modal focus traps broken | Fix before merge |
| P1 | Missing deps that cause stale UI, a11y name/keyboard blockers on primary flows | Fix in this pass |
| P2 | Perf on hot paths (unstable context, huge lists) | Fix if in scope |
| P3 | Style / optional design tags | Only if user asked for cleanup |

## Safe fix habits

- Keep the diff limited to files and lines implied by findings (+ minimal shared helpers).
- Prefer semantic HTML / local state fixes over config waivers.
- After fixing a11y findings on interactive UI, do a quick keyboard pass (see `react-a11y`).
- Do not commit, push, or open PRs unless the user asked.

## When stuck offline

- `npx -y react-doctor@latest rules explain <rule>` for local rationale.
- `npx -y react-doctor@latest rules list --category <Category>` to see related rules.
- If a rule looks like a false positive, note it and continue; only disable with user approval.
