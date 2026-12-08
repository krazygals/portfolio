# 003 — Replace transition-all on interactive chrome

- **Status**: TODO
- **Commit**: 0251f66
- **Severity**: MEDIUM
- **Category**: Performance / purpose
- **Estimated scope**: 2 files

## Problem

```html
<!-- src/pages/contact.astro:106 -->
class="... transition-all"
<!-- src/pages/work.astro:51 -->
class="... transition-all duration-300"
```

`transition-all` animates unintended properties off-GPU.

## Target

```html
class="... transition-[color,border-color] duration-150"
<!-- work marquee links -->
class="... transition-opacity duration-150"
```

Durations ≤200ms; hover color uses default `ease`.

## Steps

1. Contact submit button: `transition-all` → `transition-[color,border-color] duration-150`.
2. Work marquee project titles: `transition-all duration-300` → `transition-opacity duration-150`.
3. Grep for remaining `transition-all` under `src/` and fix the same way.

## Boundaries

- Do NOT restyle colors or layout.
- Do NOT touch neural WebGL.

## Verification

- **Mechanical**: `rg 'transition-all' src` returns none (or only intentional comments).
- **Feel check**: hover contact button / work titles — only color/opacity ease; no size jitter.
