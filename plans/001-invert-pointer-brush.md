# 001 — Invert neural pointer brush to attract

- **Status**: TODO
- **Commit**: 0251f66
- **Severity**: HIGH
- **Category**: Physicality & purpose
- **Estimated scope**: 2 files, small

## Problem

The “Light Brush” displaces mass **away** from the mouse ray, so the bust feels anti-magnetic.

```js
/* src/scripts/neural-network.js:113-122 — current */
raycaster.ray.closestPointToPoint(position, closest);
deltaPosition.subVectors(position, closest); // P − closest → outward
out.copy(deltaPosition).multiplyScalar(strength / distance);
```

```glsl
/* src/scripts/neural-particles.js:40-48 — current */
vec3 away = world - closest;
world += normalize(away) * soft * uForceStrength * 18.0;
```

## Target

Inward gather (magnetic / Particleify Light Brush):

```js
deltaPosition.subVectors(closest, position); // closest − P → toward ray
out.copy(deltaPosition).multiplyScalar(strength / Math.max(distance, 1e-4));
if (brush) out.y += strength * 0.35; // keep lift
```

```glsl
vec3 toward = closest - world;
world += normalize(toward) * soft * uForceStrength * 18.0;
world.y += soft * uForceStrength * 8.0;
```

Keep spring restore (`integrateSpring`) unchanged. Do not change orbit/zoom.

## Repo conventions to follow

- Particleify-inspired constants live at top of `neural-network.js` (`FORCE_BRUSH`, `POINTER_VIEW_FRACTION`).
- Exemplar reduced-motion gating already exists around `brushActive`.

## Steps

1. In `pointerForceAt`, flip `deltaPosition` to `closest − position`.
2. In fiber vertex shader, rename `away` → `toward = closest - world` and displace along `normalize(toward)`.
3. Optionally reduce fiber multiplier from `18.0` → `12.0` if gather feels sticky; keep lift term.

## Boundaries

- Do NOT change camera entrance, focus flight, or Orbit clamps.
- Do NOT add dependencies.
- Do NOT invert when `brush === false` if you later use true repel mode — today all call sites pass `true`.

## Verification

- **Mechanical**: `npm run build`
- **Feel check**: hover slowly across bust — particles/fibers gather under cursor and lift slightly; leave → spring home. DevTools 10% speed on rAF not applicable; compare screenshots before/after hover.
- **Done when**: under-cursor region densifies rather than clearing a void.
