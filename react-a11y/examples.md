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

## Modal focus pattern (sketch)

```tsx
function Dialog({ open, titleId, onClose, children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => previouslyFocused?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      ref={panelRef}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      {children}
    </div>
  );
}
```

Prefer a tested library dialog (Radix, React Aria, Headless UI) when the project already has one — still verify focus restore and Escape.

## Toggle button state

```tsx
<button
  type="button"
  aria-pressed={isMuted}
  onClick={() => setIsMuted((value) => !value)}
>
  {isMuted ? "Unmute" : "Mute"}
</button>
```
