---
name: react-a11y
description: "Audit and fix React UI accessibility: semantics, keyboard, focus, names, contrast, and live regions. Use when building or reviewing interactive UI, forms, dialogs, or when asked about a11y or WCAG."
---

# React Accessibility

Ship interactive React UI that works with keyboard, screen readers, and contrast needs — not just the mouse and happy-path visuals.

Prefer fixing **semantics and structure** over bolting on ARIA. Use the platform first (`button`, `a`, `label`, `dialog`, landmarks); add ARIA when HTML cannot express the pattern.

For automated React diagnostics that include a11y rules, also run the `react-doctor` skill. For visual design constraints, see `frontend-design`. For fast component tests, see `write-tests` — and cover critical a11y contracts with roles/names or E2E when this skill’s fixes matter.

## Workflow

1. **Identify the interaction** — navigation, form, dialog/popover, menu, tabs, disclosure, live updates, or custom control.
2. **Check the HTML contract** — correct element, accessible name, state exposed to AT, focus order.
3. **Keyboard path** — Tab/Shift+Tab reach every control; Enter activates links and buttons, Space activates buttons and toggles checkboxes; Escape closes overlays; arrow keys only where the pattern requires them.
4. **Fix the smallest correct pattern** — see [examples.md](examples.md) for dialog, form labels, and toggle buttons.
5. **Verify** — keyboard-only pass on the changed flow; axe or `react-doctor`/`design` scan when available; add or update a role/name assertion for the regression risk you fixed.

## Non-negotiables

- **Names**: Every interactive control has an accessible name (visible text, `aria-label`, or `aria-labelledby`). Icon-only buttons need an explicit name.
- **Keyboard**: No action available only on hover or pointer. Do not remove focus outlines without a clearer replacement.
- **Focus management**: Opening a modal moves focus inside; closing restores focus to the invoker; focus stays inside and the rest of the page is inert while the modal is open (native `<dialog>.showModal()` does all three).
- **Forms**: Associate labels with inputs (`htmlFor` / `id` or wrap). Error text is linked via `aria-describedby` (and `aria-invalid` when invalid).
- **State**: Use semantic state (`disabled`, `aria-expanded`, `aria-pressed`, `aria-selected`, `aria-current`) instead of color or text alone.
- **Motion & contrast**: Respect `prefers-reduced-motion`. Contrast meets WCAG AA: 4.5:1 for text, 3:1 for large text (24px+, or 18.66px+ bold), and 3:1 for UI component boundaries, essential icons, and focus indicators.
- **Images**: Meaningful images need `alt`; decorative images use empty `alt` (or CSS background).

## ARIA rules of thumb

- Use the native element instead of re-creating it (`<button>`, not `div role="button"`), and do not override native semantics (`<h2 role="tab">` — wrap or nest instead).
- Never use ARIA to “fix” broken markup when changing the element is possible.
- Hidden content: `hidden`, CSS that removes from a11y tree, or `aria-hidden` — but never `aria-hidden` on a focusable element or its ancestors.
- Live regions for status messages that appear without focus moving: `role="status"` (polite) for routine updates, `role="alert"` (assertive) only for urgent ones. Render the region before its text changes — a polite region inserted together with its content is often not announced — and keep updates short.

## Testing guidance

- Prefer **role + accessible name** queries for a11y contracts (`getByRole('button', { name: 'Save' })`).
- The `write-tests` speed shortcuts (container `querySelector`) are fine for wiring tests; do **not** use them as the only proof for dialog focus, names, or keyboard behavior.
- Manual check: Tab through the flow once with the screen dimmed enough that focus rings must be obvious.

## Checklist

- [ ] Correct semantic elements (or justified ARIA pattern)
- [ ] Accessible names on all controls
- [ ] Full keyboard path; Escape closes overlays
- [ ] Focus move + restore for dialogs/popovers
- [ ] Labels and error linkage on forms
- [ ] Visible focus; reduced-motion considered
- [ ] Regression coverage for the fixed contract (role/name or E2E)
