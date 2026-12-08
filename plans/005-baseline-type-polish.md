# 005 — Baseline typography polish (feel-better / baseline-ui)

- **Status**: TODO
- **Commit**: 0251f66
- **Severity**: LOW
- **Category**: Typography
- **Estimated scope**: 1 file

## Problem

Missing root font smoothing and text-wrap rules expected by `make-interfaces-feel-better` / `baseline-ui`.

## Target

```css
/* src/index.css — html, body */
html {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
h1, h2, h3, .header-one {
  text-wrap: balance;
}
.body-copy, p {
  text-wrap: pretty;
}
```

Do **not** change letter-spacing already tuned for Header One / subtitles unless asked (baseline-ui says never modify tracking unless requested — preserve existing tracking).

## Steps

1. Add antialiased to `html`.
2. Add `text-wrap: balance` to heading / `.header-one` rules.
3. Add `text-wrap: pretty` to `.body-copy` (and optionally `p`).

## Boundaries

- Do NOT swap fonts or weights.
- Do NOT add `tabular-nums` globally (only if a live counter appears).

## Verification

- **Feel check**: long hero title wraps more evenly; About body orphans reduced on narrow width.
- **Done when**: rules present in compiled CSS.
