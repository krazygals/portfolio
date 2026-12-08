# 004 — Add motion tokens; shorten project focus flight

- **Status**: TODO
- **Commit**: 0251f66
- **Severity**: MEDIUM
- **Category**: Cohesion / duration
- **Estimated scope**: 2 files

## Problem

No shared ease tokens. Project focus uses `FOCUS_SECONDS = 1.05` with `power3.inOut` — over the ≤300ms UI / ≤500ms modal budget for a frequent project pick.

```js
/* src/scripts/neural-network.js:10-11 — current */
const FOCUS_SECONDS = 1.05;
const ENTRANCE_SECONDS = 2.45; // rare — OK for marketing hero
```

## Target

```css
/* src/index.css :root */
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--duration-ui: 180ms;
--duration-panel: 240ms;
```

```js
const FOCUS_SECONDS = 0.48; // select / deselect camera flight
// keep ENTRANCE_SECONDS ~2.45 (rare first-run delight)
// startFlight default ease: "power3.out" for focus; entrance stays power3.inOut
```

## Steps

1. Add tokens to `:root` in `src/index.css`.
2. Set `FOCUS_SECONDS` to `0.48`; use `ease: "power3.out"` for non-entrance `startFlight` calls.
3. Wire CSS panel transitions (plan 002) to `var(--ease-out)` / `var(--duration-panel)`.

## Boundaries

- Do NOT shorten entrance below ~2s without product ask.
- Do NOT change brush physics (plan 001).

## Verification

- **Feel check**: click project → camera settles ~0.5s; spam clicks interrupt cleanly. Entrance still reads as overview→network.
- **Done when**: focus <500ms; tokens exist in `:root`.
