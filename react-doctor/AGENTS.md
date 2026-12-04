# React Doctor

Scan and fix React diagnostics with react-doctor. Full instructions live in [SKILL.md](SKILL.md).

## Quick commands

```bash
# After local React edits (regression check)
npx -y react-doctor@latest --verbose --scope changed

# Full project scan
npx -y react-doctor@latest --verbose

# Design / UI composition rules only
npx -y react-doctor@latest design --verbose
```

Fix errors first, re-run until the relevant scope is clean or findings are explicitly deferred. Offline triage steps: [references/triage.md](references/triage.md). Do not commit or open PRs as part of this workflow.
