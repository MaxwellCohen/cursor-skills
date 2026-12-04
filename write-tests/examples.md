# Fast component test template

Use this as a starting point. Keep mocks at the top, assert from a scoped subtree, and flush effects with `act`.

```tsx
import { render, act, within, fireEvent } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

vi.mock("lucide-react", () => ({
  Check: () => <span data-testid="check" />,
}));

vi.mock("@/lib/form-action", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/form-action")>();
  return {
    ...actual,
    submit: vi.fn().mockResolvedValue({ ok: true }),
  };
});

// Import after mocks
import { StatusForm } from "./StatusForm";
import { submit } from "@/lib/form-action";

describe("StatusForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the idle state", () => {
    const { container } = render(<StatusForm />);
    expect(container).toMatchInlineSnapshot(`
      <div>
        <form data-testid="status-form">
          <button type="submit">
            Save
          </button>
        </form>
      </div>
    `);
  });

  it("wires submit to the action module", async () => {
    const { container } = render(<StatusForm />);
    const form = container.querySelector('[data-testid="status-form"]');
    if (!(form instanceof HTMLElement)) {
      throw new Error("expected status-form");
    }

    await act(async () => {
      fireEvent.submit(form);
    });

    expect(submit).toHaveBeenCalledTimes(1);
    expect(within(form).getByRole("button", { name: "Save" })).toBeTruthy();
  });
});
```

## Timer variant

Only when the component under test uses `setTimeout` / debounce:

```tsx
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("shows saved after debounce", async () => {
  const { container } = render(<AutosaveIndicator />);
  const root = container.querySelector('[data-testid="autosave"]');
  if (!(root instanceof HTMLElement)) throw new Error("expected autosave");

  await act(async () => {
    fireEvent.click(within(root).getByRole("button", { name: "Save" }));
    await vi.advanceTimersByTimeAsync(300);
  });

  expect(root.textContent).toContain("Saved");
});
```
