---
name: react-expert
description: Writes performant React code and refactors inefficient patterns. Use whenever editing or creating .jsx or .tsx files, implementing React components, optimizing slow UIs, or fixing re-render issues.
---

# React Expert

Write fast React code and fix inefficient patterns. Profile first; optimize only where it matters.

For automated scans and score regressions after edits, use the `react-doctor` skill. This skill is for authoring and targeted performance fixes.

## Profile First

- Do not add `memo` / `useCallback` / `useMemo` preemptively.
- Use React DevTools Profiler (or a runtime trace) to identify real bottlenecks.
- If the project uses the React Compiler, prefer fixing underlying unstable patterns over hand-memoizing everything. Manual `useMemo` / `useCallback` still help for: non-compiled third-party boundaries, effect dependency stability, and expensive pure work on large inputs.

## Writing Fast Code (Prevention)

- **Avoid unstable identities where they hurt** — Inline `{}` / `[]` as props to *memoized* children or context providers create new references every render. With the Compiler, often leave them; without it (or at compiler boundaries), hoist, stabilize, or split.
- **Stable callbacks** — Use `useCallback` when passing handlers to memoized children or listing them in effect deps; otherwise prefer inline functions.
- **Expensive computations** — Use `useMemo` only for costly derivations (filtering/sorting large lists, heavy transforms).
- **Context** — Split contexts by update frequency; avoid putting frequently-changing values in a single context.
- **Code splitting** — Use `React.lazy` + `Suspense` for route-level or heavy below-the-fold components.
- **Lists** — Virtualize long lists (react-window, @tanstack/react-virtual) when rendering 100+ items.
- **Async React** — Use `useTransition`, `useOptimistic`, and `useActionState` for non-blocking updates and optimistic UI.
- **Effect event handlers** — Use `useEffectEvent` (when available in the project's React version) for event-like logic inside effects so you can read latest props/state without re-subscribing. Do not put Effect Events in dependency arrays.

## Async React (useTransition, useOptimistic, useActionState)

- **useTransition** — `[isPending, startTransition]`. Wrap non-urgent updates in `startTransition` to keep the UI responsive. State updates after `await` must be wrapped in another `startTransition`.
- **useOptimistic** — `[optimisticState, setOptimistic]`. Show instant UI feedback while an Action runs; React reverts when the Action completes. Call `setOptimistic` only inside an Action (`startTransition` / form action). Prefer the updater form so you do not close over a stale optimistic value.
- **useActionState** — `[state, dispatchAction, isPending]`. Manages state from async Actions (forms, mutations). Call `dispatchAction` from an Action.

**Pattern:** `startTransition` for the async wrapper, `useOptimistic` for instant feedback, `useActionState` for action-derived state (errors, results).

## Fixing Inefficient Code (Optimization)

- **Re-render cascades** — Trace from parent; fix by memoizing children, stabilizing props, or splitting context.
- **Object/array in props** — Extract to module scope / `useMemo`, or remove the memo boundary if the Compiler already handles it.
- **Inline functions as props** — Wrap in `useCallback` when the child is memoized and re-renders are costly.
- **Heavy work in render** — Move to `useMemo` or derive outside render when possible.
- **Large lists** — Add virtualization; avoid mapping thousands of DOM nodes.

## Patterns to Avoid

- `memo` on every component (adds overhead; use only where profiling shows benefit).
- Creating components inside other components (new reference each render).
- Spreading `...props` into memoized children when props include unstable values.
- Single giant context for entire app state.
- Hand-rolling `useMemo` for trivial values in Compiler-enabled apps "just in case."

## Examples

**Inline object in props (before → after, no Compiler):**

```tsx
// Before: new object every render, breaks memo
<ExpensiveChild style={{ margin: 8 }} />

// After: stable reference
const style = useMemo(() => ({ margin: 8 }), []);
<ExpensiveChild style={style} />
```

**Context split (before → after):**

```tsx
// Before: theme + user both in one context; theme changes re-render user consumers
const AppContext = createContext({ theme: "light", user: null });

// After: split by update frequency
const ThemeContext = createContext("light");
const UserContext = createContext(null);
```

**Async with useTransition + useOptimistic (updater form):**

```tsx
function LikeButton({ isLiked, onLike }: { isLiked: boolean; onLike: () => Promise<void> }) {
  const [isPending, startTransition] = useTransition();
  const [optimisticLiked, setOptimisticLiked] = useOptimistic(isLiked);

  function handleClick() {
    startTransition(async () => {
      setOptimisticLiked((current) => !current);
      await onLike();
    });
  }

  return (
    <button type="button" onClick={handleClick} disabled={isPending}>
      {optimisticLiked ? "Liked" : "Like"}
    </button>
  );
}
```

## Checklist

- [ ] Profiled (or had clear evidence) before optimizing
- [ ] No unstable props/context values on hot memoized boundaries
- [ ] Callbacks stabilized only where deps or memoized children require it
- [ ] Expensive derivations memoized; trivial ones left alone under Compiler
- [ ] Long lists virtualized; heavy routes lazy-loaded
- [ ] Context split by update frequency
- [ ] Async actions use `useTransition`; optimistic UI uses updater-style `useOptimistic`
- [ ] Effect Events used instead of lying effect deps when appropriate
