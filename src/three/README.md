# ZUNIA — 3D Scene README (3D-scene agent scope)

Brand: **ZUNIA — "Carried in gold light."**
Palette: Champagne Gold `#C6A15B` · Light Gold `#E3C98F` · Warm Ivory `#F5EFE6` ·
Espresso `#2E1F16` · Soft Black `#0E0C0A` · Deep Bronze `#6E4F2A`.
Fonts (self-hosted via `@fontsource`): Cormorant Garamond + Italiana + Jost.

> Hybrid stack (per Faizan's correction 2026-11-30 — final look decides,
> not the tool list): the scene is an **R3F v9 + Drei v10 canvas hosting
> vanilla Three.js objects/materials** wherever vanilla is more
> deterministic or cheaper. See "What is used where" below.

## Files (this agent owns these — do NOT edit App.jsx / Hero.jsx / index.css / index.html)

| File | What it is |
|---|---|
| `src/components/HandbagCanvas.jsx` | The only component the DOM agent needs. Canvas wrapper, DPR cap, off-screen pause, reduced-motion, WebGL fallback, imperative `sceneRef` API. |
| `src/three/SceneRig.jsx` | Camera film (keyframes), lighting rig, RoomEnvironment PMREM, fog. Exports `sampleKeys(t)`, `explodeAt(t)`, `KEYS`. |
| `src/three/Handbag.jsx` | Procedural Aurelle Tote — extruded tapered body, flap, handle, strap, gold clasp/rings/feet, stitching, lining. |
| `src/three/Environment.jsx` | Gold arches / columns / rings, reflective floor, light shafts, glow, gold dust. |
| `src/three/materials.js` | Leather / gold / lining PBR materials + `COLOURWAYS` + `applyColourway()`. |
| `src/three/textures.js` | Procedural canvas textures: leather grain (bump + roughness), stitch dashes, glow sprite, backdrop gradient. No external images. |
| `src/three/webgl.js` | `webglSupported()` probe, `prefersReducedMotion()`, `isCoarsePointer()`. |
| `src/hooks/useScrollProgress.js` | Shared ref factories (`useScrollProgress`, `usePointer`) + `clamp01`. |
| `src/three/index.js` | Barrel exports for the DOM / QA agents. |

## What is used where, and why

- **R3F Canvas + Drei** — scene hosting, `MeshReflectorMaterial`
  (reflective floor) and `ContactShadows`. Drei wins here: a hand-rolled
  reflector is a large, bug-prone shader; the Drei one is proven.
- **Vanilla Three.js objects/materials** — the bag itself
  (`ExtrudeGeometry`, `TorusGeometry`, `TubeGeometry`,
  `MeshPhysicalMaterial` leather/gold), the procedural canvas textures,
  `RoomEnvironment` PMREM, fog, and all lights. Vanilla wins here:
  deterministic, no React reconciliation in the render loop, and the
  exact VANTA-proven material values carry over unchanged.
- **Scroll camera — vanilla-style deterministic keyframes inside R3F
  `useFrame`** — the camera is a pure function of progress `t`:
  `KEYS` keyframes sampled with smootherstep (same skeleton as
  `vanta-one/.../HeadphonesScene.js`, different path), then damped
  toward the target `t` (`THREE.MathUtils.damp`, rate 3.5/s). No
  React state per frame; the DOM agent only writes a ref.
- **No postprocessing / no bloom — deliberate.** Fog + focus pull
  (camera dolly from 8.4 → 3.4) + additive light-shaft cones and glow
  sprites give the volumetric feel. Bloom would cost a full
  EffectComposer pass (notably on mobile SwiftShader-class GPUs) and
  risks the cheap-glow look the brief bans. If QA stills prove a need,
  add selective bloom at half resolution on desktop only — it is a
  one-line addition, not a re-architecture.
- **GSAP / Lenis** — installed and pinned, but owned by the DOM agent:
  they drive `progressRef` (Lenis + ScrollTrigger scrub). The 3D side
  only reads the ref, so the scene also works with plain scroll.
- **No Motion Studio / Flow / AI Studio assets in the 3D scene.**
  The bag is procedural by brief; AI stills are editorial plates for
  the DOM agent's lookbook sections, never fake 3D.

## API contract for the DOM agent

```jsx
import { useRef } from 'react'
import HandbagCanvas from './components/HandbagCanvas.jsx'
import { useScrollProgress, usePointer } from './hooks/useScrollProgress.js'

const progressRef = useScrollProgress()   // { current: 0..1 }
const pointerRef = usePointer()           // { x: -1..1, y: -1..1 }
const sceneRef = useRef(null)

// In the Lenis + ScrollTrigger wiring:
//   onUpdate: (self) => { progressRef.current = self.progress }
// (pointerRef is filled by usePointer's own listener, or write it yourself.)

<HandbagCanvas
  progressRef={progressRef}
  pointerRef={pointerRef}
  colourway="champagne"          // 'champagne' | 'espresso' | 'noir'
  sceneRef={sceneRef}
/>

// Imperative API (also on window.__zuniaScene for QA / reel capture):
sceneRef.current.setProgress(0.5)      // jump the camera (damped)
sceneRef.current.getProgress()         // -> 0..1
sceneRef.current.setColourway('noir')  // colour swap, no new geometry
sceneRef.current.getColourway()        // -> 'champagne' | ...

// Live debug handle (written every frame, no React state):
window.__zuniaDebug // -> { t, explode, cam: [x, y, z] }
// `t` is the damped camera progress actually applied; `cam` is the
// live camera position. Use it to verify convergence without waiting
// on slow screenshots: poll until t is within 0.01 of the target.
// NOTE (headless QA): SwiftShader renders ~0.2-0.5 fps with the
// reflector + shadows, so damping converges slowly in WALL-CLOCK
// time there (a few frames per 20 s). On a real 60 fps browser the
// same damping converges in ~1 s. A screenshot that still shows an
// early framing after a short wait under SwiftShader is a test-env
// artifact, not a rig bug — confirm with __zuniaDebug.t first.
```

- **Camera path:** wide hero (t=0) → approach + orbit right (t≈0.3) →
  orbit left (t≈0.45) → craft/explode window (t 0.42→0.74, flap lifts,
  handle rises, clasp comes forward, lining revealed) → close approach
  (t≈0.65) → macro on clasp/grain/stitching (t=1).
- **Idle:** gentle float (`sin`, ±0.05) + slow turn (±0.04 rad) + pointer
  parallax (damped, ±0.3 x / ±0.18 y on camera). Frozen under
  `prefers-reduced-motion` — static framed shot at t=0.
- **Colourways** swap material colours only; stitch thread colour
  follows the colourway (bronze on champagne, blush on espresso,
  gold on noir).

## Performance

- DPR `[1, 2]` desktop, `[1, 1.75]` coarse pointers / mobile.
- Renderer pauses off-screen (`IntersectionObserver` → `frameloop="never"`).
- One shadow-casting light (warm directional key, 2048 PCFSoft).
- Gold dust capped at 120 points; no postprocessing chain.
- Bundle (measured 2026-11-30): `dist/assets/index-*.js` 1,312.90 kB
  (373.48 kB gzip) — slightly over the strategy's ~350 kB gz target,
  the R3F + Drei premium over vanilla three. Mitigation available to
  the DOM agent: lazy-load `<HandbagCanvas />` below the fold /
  `React.lazy` + dynamic `import()` so the hero JS splits; the scene
  itself needs no change.
- WebGL unavailable → `<HandbagCanvas />` renders a static
  `.zunia-fallback` CSS-gradient div (`data-webgl="unsupported"`).
  The DOM agent can also probe first with exported `webglSupported()`.

## Installed versions (verified 2026-11-30, `npm install` — no conflicts)

react 19.3.1 · react-dom 19.3.1 · vite 8.3.4 · tailwindcss 4.3.3 ·
@tailwindcss/vite 4.3.3 · three 0.186.1 · @react-three/fiber 9.8.2 ·
@react-three/drei 10.7.9 · gsap 3.15.0 · lenis 1.3.29 ·
@fontsource/cormorant-garamond 5.3.0 · @fontsource/italiana 5.3.0 ·
@fontsource/jost 5.3.0 · @vitejs/plugin-react 6.3.0.
`npm run build` passes (4.55 s). `npm run dev` serves HTTP 200.

## Honest limits

- Procedural bag, not CAD / product photography: stitching is a
  dashed canvas texture + edge strips (reads at hero/macro distance,
  not a true thread macro); no soft-body/cloth simulation — the
  structured shape is the design choice.
- No DOF postprocessing: the macro "focus pull" is a camera dolly,
  not optical depth of field; the background falls off via fog.
- SwiftShader (headless Chromium) renders the scene but screenshots
  are extremely slow — visual QA should run in a real browser or on
  the laptop GPU; see `qa-hero-*.png` in the project root if present.
- `src/App.jsx` in this scaffold is a PLACEHOLDER (300vh scroll
  driver feeding `progressRef`) so the build/dev server run — the DOM
  agent replaces it with the real page.
