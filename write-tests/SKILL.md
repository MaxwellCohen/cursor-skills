---
name: write-tests
description: Writes fast React component tests (Vitest + React Testing Library) using snapshot testing, container queries, mocked design system components, fake timers, and deterministic async handling. Targets ~60ms per test—slow tests are unacceptable. Use when the user asks for a test to be written, when adding tests, or when creating test files.
---

# Write Tests

## Stack

Assume **Vitest** and **React Testing Library** (`render`, `act`, `within`, `fireEvent` / `userEvent`).

## Approach

Prefer **snapshot testing** for render assertions and **container queries** for interactions. Avoid `screen.getByRole` and `screen.getByText`—they traverse the DOM and slow tests down. Mock heavy dependencies to keep tests fast and focused. Use **fake timers** and **deterministic async** instead of polling.

**When to mock:** Mock when a module is large (internal 400+ line file, or external package like `lucide-react`/`recharts`) and the component uses only a few exports. Don't mock tiny utilities or the component under test.

## Tradeoffs

This skill is **speed-first**. Testing Library recommends `getByRole` / `getByText` because they align with how users and assistive technology experience the UI. This doc avoids them for performance—that is **intentional**, not universal RTL best practice. For **accessibility-critical flows**, prefer role queries in those tests anyway, or cover the behavior in E2E—even when that pushes tests past the 60ms target.

## Performance Threshold

**Every test should aim to complete in under 60ms** (a **target**, not a guarantee—CI runners and load can vary). Run with `--reporter=verbose` to see per-test timing; use Vitest’s slow-test warnings or thresholds if you need enforcement in CI. If a test exceeds the target, apply the mocking and async patterns below. Do not merge consistently slow tests without a documented reason.

---

## Mocking Strategy

### Mock Design System and Large Dependencies

Mock UI components (`@/components/ui/*`) and **large external packages** (`lucide-react`, `recharts`) with simple passthroughs. When a component imports one or two exports from a large package, mock the entire module—import time can drop from hundreds of ms to single digits. **Place mocks at the top of the file, before the component import** (Vitest hoists them).

```tsx
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({
    children,
    asChild,
  }: {
    children: React.ReactNode;
    asChild?: boolean;
  }) => (asChild ? <>{children}</> : <button type="button">{children}</button>),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuCheckboxItem: ({
    children,
    checked,
    onCheckedChange,
  }: {
    children: React.ReactNode;
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
  }) => (
    <div
      role="checkbox"
      aria-checked={checked}
      onClick={() => onCheckedChange?.(!checked)}
    >
      {children}
    </div>
  ),
}));

// lucide-react: mock only the icons the component uses
vi.mock("lucide-react", () => ({
  ChevronDown: () => <span data-testid="chevron-down" />,
  Check: () => <span data-testid="check" />,
  Copy: () => <span data-testid="copy" />,
}));

// recharts: minimal passthrough when component only needs structure
vi.mock("recharts", () => ({
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
```

For interactive components, preserve `onCheckedChange` / `onChange` / `onClick` so behavior can be tested.

### Mock Heavy Internal Modules

When a component imports a small export from a large internal file (e.g. `RenderBytesValue` from a 400-line `RenderTableValue`), mock the module to avoid loading the full dependency tree. Import time can drop from ~400ms to ~50ms.

```tsx
vi.mock("@/components/page-speed/lh-categories/table/RenderTableValue", () => ({
  RenderBytesValue: ({
    value,
    className,
  }: {
    value: unknown;
    className?: string;
  }) => {
    const bytes = Math.floor(Number(value));
    const kb = bytes / 1024;
    const mb = kb / 1024;
    const display =
      mb > 1
        ? `${mb.toFixed(2)} MB`
        : kb > 1
          ? `${kb.toFixed(2)} KB`
          : `${bytes} bytes`;
    return (
      <span title="bytes" className={className ?? ""}>
        {display}
      </span>
    );
  },
}));
```

Preserve the mock's output format so snapshots stay valid. Inline only the minimal logic needed.

### Mock Radix Accordion

Radix Accordion pulls in animations and complex state. When tests only need expand/collapse behavior, mock with a lightweight `useState` + context implementation. Cuts render time significantly.

```tsx
vi.mock("@/components/ui/accordion", () => {
  const React = require("react");
  const AccordionContext = React.createContext<{
    value: string[];
    onValueChange: (v: string[]) => void;
    type: "single" | "multiple";
  }>({ value: [], onValueChange: () => {}, type: "single" });
  const ItemValueContext = React.createContext<string>("");
  const Accordion = ({
    children,
    type = "single",
  }: {
    children: React.ReactNode;
    type?: "single" | "multiple";
  }) => {
    const [value, setValue] = React.useState<string[]>([]);
    return (
      <AccordionContext.Provider
        value={{ value, onValueChange: setValue, type }}
      >
        {children}
      </AccordionContext.Provider>
    );
  };
  const AccordionItem = ({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) => (
    <ItemValueContext.Provider value={value}>
      {children}
    </ItemValueContext.Provider>
  );
  const AccordionTrigger = ({ children }: { children: React.ReactNode }) => {
    const ctx = React.useContext(AccordionContext);
    const itemValue = React.useContext(ItemValueContext);
    const isOpen = ctx.value.includes(itemValue);
    const toggle = () => {
      const next = isOpen
        ? ctx.value.filter((v) => v !== itemValue)
        : [...ctx.value, itemValue];
      ctx.onValueChange(next);
    };
    return (
      <button type="button" onClick={toggle}>
        {children}
      </button>
    );
  };
  const AccordionContent = ({ children }: { children: React.ReactNode }) => {
    const ctx = React.useContext(AccordionContext);
    const itemValue = React.useContext(ItemValueContext);
    const isOpen = ctx.value.includes(itemValue);
    return isOpen ? <div>{children}</div> : null;
  };
  return { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
});
```

### Mock Child Table Components

When testing a parent that renders `DataTableHeader` / `DataTableBody`, mock those to avoid loading Popover, SortingButton, ColumnResizer, JSUsageTable, etc. Use the table instance's `getHeaderGroups()` and `getRowModel()` to render minimal thead/tbody.

### Mock Form Actions and Child Components

When integration tests are slow because they run real async logic (validation, fetch, file processing), **extract the action logic** to a separate module and unit test it. Then **mock the action** in integration tests so they verify UI wiring only (form displays error/success). This can cut 500ms+ tests to ~15ms.

```tsx
vi.mock("@/components/lh/input-form-action", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    executeSubmit: vi.fn().mockResolvedValue({ error: null, success: false }),
  };
});
// In specific tests: vi.mocked(executeSubmit).mockResolvedValueOnce({ error: '...', success: false });
```

**Mock child components** (e.g. LhTextInput, LhFileInput) with minimal implementations that preserve the DOM structure tests need (same IDs, placeholders). **Consolidate redundant integration tests**—when action logic is fully unit tested, keep 1–2 integration smoke tests per flow (error + success) instead of duplicating every validation case.

### Shared Mock Modules

Consolidate duplicate mocks into a shared module (e.g. `__mocks__/input-form-mocks.tsx`). Export mock implementations. Use async import in `vi.mock`:

```tsx
vi.mock("@/components/lh/input-form-action", () =>
  import("./__mocks__/input-form-mocks").then((m) => m.inputFormActionMock),
);
```

**Never use `vi.hoisted()`.** If a mock needs a spy or shared behavior, put `vi.fn()` inside the mock factory, use `importOriginal` + spread, or move the implementation into a **shared mock module**—do not use `vi.hoisted()`.

### Pass-Through Mock for Isolation

When one test file mocks a module but another needs the **real** implementation, use a pass-through mock to avoid leakage:

```tsx
vi.mock("@/components/lh/input-form-action", async (importOriginal) => {
  const actual = await importOriginal();
  return actual;
});
```

### Card/Table Passthroughs

When testing structure-only (not Card/Table internals), mock `@/components/ui/card` and `@/components/ui/table` as `<div>{children}</div>` or `<table>{children}</table>` passthroughs to cut render time.

---

## Fake Timers and Deterministic Async

Use fake timers **only** when the code uses `setTimeout`, `setInterval`, or debounce. **Do not use fake timers** for `useTransition`, `useActionState`, or other microtask-based async—they add overhead without benefit.

```tsx
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
```

Replace `waitFor` and `findBy*` with deterministic alternatives:

| Scenario                                        | Use                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| Flush effects (`useEffect` that sets state)     | `await act(async () => {})`                                        |
| Known delays (form processing)                  | `await act(async () => { await vi.advanceTimersByTimeAsync(1); })` |
| Microtask flush (sync validation, mocked fetch) | `await act(async () => {})`                                        |

```tsx
async function flushProcessing() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
}
// After submitForm(): await flushProcessing();
```

---

## Render and Interaction Tests

### Snapshots

Use snapshots for verifying component output. Cover different states with separate snapshots (loading, error, with filters applied).

**Noise control:** Large snapshots churn on every markup tweak and can hide real regressions in a big diff. Prefer **smaller surfaces**: `toMatchInlineSnapshot()` for compact trees, or **one or two explicit `expect` assertions** on critical user-visible strings or attributes alongside a snapshot for layout. Reserve full-container snapshots for when the whole tree is the contract.

```tsx
it("renders default state", () => {
  const { container } = render(<MyComponent {...props} />);
  expect(container.firstChild).toMatchSnapshot();
});
```

### Interactions

Default to **`container.querySelector` / `querySelectorAll`** for speed; avoid **unscoped** `screen.getByRole` and `screen.getByText`. See **Scoped queries** below and **Tradeoffs** for when `within(subtree).getBy*` or E2E is appropriate.

**Scoped queries:** When the UI has multiple buttons, links, or inputs, **do not** use `container.querySelector('button')` alone—you can target the wrong node. **Narrow the tree first:** `querySelector` / `querySelectorAll` **inside** a stable wrapper (`data-testid`, `section`, form) you control, then `find` by text or index on that list only.

```tsx
const { container } = render(<MyComponent />);
const toolbar = container.querySelector('[data-testid="toolbar"]');
const resetButton = toolbar
  ? Array.from(toolbar.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Reset Filters",
    )
  : undefined;
fireEvent.click(resetButton!);
```

If disambiguation by scoped `querySelectorAll` + `find` is still brittle, **`within(subtree)` from RTL** limits Testing Library queries to that subtree (e.g. `within(toolbar!).getByRole('button', { name: /reset/i })`). That still uses role queries but searches a small DOM slice instead of `screen`—prefer this over unscoped `screen.getBy*` when you need a role match. See **Tradeoffs** for when accepting slower queries is appropriate.

**`fireEvent` vs `userEvent`:** **`fireEvent`** is faster and fine for simple clicks and changes. Use **`@testing-library/user-event`** (`userEvent.setup()` then `userEvent.click` / `keyboard` / `paste`) when fidelity matters: combobox/listbox, tab order, multi-step keyboard flows, or paste—accept the extra milliseconds there.

```tsx
const button = container.querySelector("button");
fireEvent.click(button!);

// Button by text when index is unreliable
const resetButton = Array.from(container.querySelectorAll("button")).find(
  (btn) => btn.textContent?.trim() === "Reset Filters",
);
fireEvent.click(resetButton!);
```

---

## Checklist

- [ ] **Every test near the ~60ms target**—use `--reporter=verbose` to verify; account for CI variance
- [ ] **Tradeoffs understood**—for a11y-sensitive UI, role/E2E coverage is documented if this skill’s fast patterns are insufficient
- [ ] Mock design system and large deps (`@/components/ui/*`, `lucide-react`, `recharts`) at top of file
- [ ] Mock heavy internal modules when component uses one export from a large file
- [ ] Mock Radix Accordion with lightweight useState impl when only expand/collapse needed
- [ ] Mock DataTableHeader/DataTableBody when testing parent table components
- [ ] Mock Card/Table as passthroughs when testing structure-only
- [ ] Extract form action logic; unit test it; mock it in integration tests
- [ ] Mock child components with minimal implementations when testing parent
- [ ] Use shared mock modules when multiple test files need same mocks
- [ ] **Never** use `vi.hoisted()`—use factory-local `vi.fn()`, `importOriginal`, or shared `__mocks__` instead
- [ ] Use pass-through mock (`return actual`) when a file needs the real module
- [ ] Snapshot tests for each distinct render state; **inline snapshots or targeted `expect`s** where full snapshots are too noisy
- [ ] **Scoped queries** when multiple similar elements—wrapper `data-testid` / subtree + `querySelectorAll` + `find`, or `within(subtree)` for disambiguation
- [ ] Interaction tests use `container.querySelector` or `querySelectorAll` + `find`; **`userEvent`** when keyboard/combobox/paste fidelity matters
- [ ] No unscoped `screen.getByRole` or `screen.getByText` (prefer `within` + role if you must match by role on a subtree)
- [ ] Fake timers only for setTimeout/setInterval/debounce—not for useTransition/useActionState

---

- [ ] Replace `waitFor` / `findBy*` with `act(async () => {})` or `flushProcessing()` / `vi.advanceTimersByTimeAsync()`
- [ ] Run `pnpm test -- -u <test-file>` to generate/update snapshots
