# 002 — Make project preview expand interruptible (no layout keyframes)

- **Status**: TODO
- **Commit**: 0251f66
- **Severity**: HIGH
- **Category**: Interruptibility / Performance
- **Estimated scope**: 1–2 files

## Problem

```css
/* src/components/NeuralNetwork.astro:208-209,237-239 — current */
.project-preview:not([hidden]) {
  display: grid;
  grid-template-rows: 1fr;
  animation: expand-preview 450ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes expand-preview {
  from { grid-template-rows: 0fr; opacity: 0; transform: translateY(0.75rem); }
}
```

Animates **layout** (`grid-template-rows`) via **keyframes** (restarts, not interruptible). Same pattern on `src/pages/index.astro:34-46` for intro collapse.

## Target

Prefer opacity + transform only for the panel chrome; if height must animate, use a measured-height accordion transition (not keyframes):

```css
.project-preview:not([hidden]) {
  display: block;
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity 220ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)),
    transform 220ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1));
}
.project-preview[hidden] {
  opacity: 0;
  transform: translateY(0.5rem);
}
```

Or keep `0fr/1fr` grid but drive it with a **CSS transition** on `grid-template-rows` (interruptible) ≤300ms, not `@keyframes`.

## Repo conventions to follow

- Reduced-motion already zeros preview animation — keep that.
- Motion tokens may land in plan 004; until then inline `cubic-bezier(0.23, 1, 0.32, 1)`.

## Steps

1. Replace `expand-preview` / `switch-preview` keyframes with transitions on `opacity` + `transform` (and optionally `grid-template-rows` as transition).
2. Cap duration at 220–280ms.
3. Mirror the same fix on home intro collapse in `index.astro` if still using 450ms grid-template-rows transition (already a transition — shorten to ≤300ms and drop simultaneous layout if possible).

## Boundaries

- Do NOT change preview markup/ARIA.
- Do NOT remove Escape/close behavior.

## Verification

- **Mechanical**: `npm run build`
- **Feel check**: spam open/close on a project — panel never restarts from collapsed mid-way; Animations panel at 10% shows transition retargeting. Reduced-motion: instant show/hide, no translate.
- **Done when**: no `@keyframes` drive preview height; duration ≤300ms.
