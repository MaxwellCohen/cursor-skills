# React a11y examples

## Icon button with an accessible name

```tsx
// Before: no name for AT
<button type="button" onClick={onClose}>
  <CloseIcon />
</button>

// After
<button type="button" onClick={onClose} aria-label="Close">
  <CloseIcon aria-hidden="true" />
</button>
```

## Labeled field with error text

```tsx
<label htmlFor="email">Email</label>
<input
  id="email"
  type="email"
  aria-invalid={Boolean(error)}
  aria-describedby={error ? "email-error" : undefined}
/>
{error ? (
  <p id="email-error" role="alert">
    {error}
  </p>
) : null}
```

## Modal dialog (native `<dialog>`)

`showModal()` moves focus inside, makes the rest of the page inert, closes on Escape, and restores focus to the invoker on close.

```tsx
function Dialog({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>{title}</h2>
      {children}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
```

Do not add `aria-modal` to a native `<dialog>`; `showModal()` already implies it. If you must build on `div role="dialog" aria-modal="true"`, you own all of it: move focus in, keep Tab inside, make the background inert (`inert` on sibling content), close on Escape, and restore focus. Prefer a tested library dialog (Radix, React Aria, Headless UI) when the project already has one — still verify focus restore and Escape.

## Toggle button state

Keep the label constant and let `aria-pressed` carry the state. Changing both ("Unmute", pressed) is announced as a contradiction.

```tsx
<button
  type="button"
  aria-pressed={isMuted}
  onClick={() => setIsMuted((value) => !value)}
>
  Mute
</button>
```
