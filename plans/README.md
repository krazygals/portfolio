# Portfolio craft audit — 2026-12-08

Skills applied (project install via `npx skills add`):

| Source | Status |
| --- | --- |
| `pbakaus/impeccable` | Installed → `.agents/skills/impeccable` |
| `emilkowalski/skills` | Installed (22 skills) |
| `jakubkrehel/make-interfaces-feel-better` | Installed |
| `ibelick/ui-skills` | **Not a skill pack** (registry site). Used `ibelick/skills` + `npx ui-skills` instead |

Commit stamp for plans: `0251f66`

## Impeccable technical health (Experience / portfolio mode)

| # | Dimension | Score | Key finding |
| --- | --- | --- | --- |
| 1 | Accessibility | 3 | Neural explorer has ARIA/focus; hero title non-selectable; faint overview contrast |
| 2 | Performance | 2 | Always-on WebGL + ticker; 635KB neural chunk; layout-animating preview |
| 3 | Theming | 2 | Root tokens exist; NeuralNetwork hard-codes many hex colors |
| 4 | Responsive | 3 | 44px targets on project nodes; touch-action none; mobile field path |
| 5 | Implementation integrity | 3 | Coherent monochrome Experience surface; intentional neural hero |
| **Total** | | **13/20** | **Acceptable — significant craft work needed** |

## Motion findings (improve-animations / review-animations)

| # | Severity | Category | Location | Finding | Fix summary |
| --- | --- | --- | --- | --- | --- |
| 1 | HIGH | Physicality | `src/scripts/neural-network.js:110-123`, `neural-particles.js:39-49` | Pointer “brush” is radial **repel** (`P − closest`); feels anti-magnetic | Invert δ to attract / Light Brush gather |
| 2 | HIGH | Interruptibility / Performance | `NeuralNetwork.astro:208-209,237-239` | Preview open uses **keyframes + `grid-template-rows`** 450ms | FLIP/transform or measured-height accordion; transition not keyframes |
| 3 | MEDIUM | Easing & duration | `neural-network.js` `FOCUS_SECONDS=1.05` | Project focus flight >300ms UI budget | Cap focus ~0.45–0.5s `power3.out` / spring |
| 4 | MEDIUM | Purpose & tokens | `contact.astro:106`, `work.astro:51` | `transition-all` on buttons/links | Explicit `color, border-color, opacity` ≤200ms |
| 5 | MEDIUM | Performance | `index.css` ticker `will-change: transform` at rest | Permanent compositor layers | Scope `will-change` to active animation only |
| 6 | LOW | Cohesion | no `--ease-*` tokens | Ad-hoc cubic-beziers | Add motion tokens in `:root` |
| 7 | LOW | Typography polish | global CSS | Missing `antialiased`, `text-wrap: balance/pretty` | baseline-ui / feel-better typography |

### Missed opportunities

1. Invert pointer force to true Light Brush (brighten + lift + **inward** gather).
2. `scale(0.97)` press feedback on `btn-red` / case-study / topbar links.
3. Shared motion tokens (`--ease-out`, `--ease-in-out`, durations).
4. Pause binary ticker / idle auto-yaw when `document.hidden` or off-screen (partially present for WebGL visibility).

## Recommended execution order

1. `001-invert-pointer-brush.md`
2. `002-preview-expand-interruptible.md`
3. `003-kill-transition-all.md`
4. `004-motion-tokens-and-focus-duration.md`
5. `005-baseline-type-polish.md`
