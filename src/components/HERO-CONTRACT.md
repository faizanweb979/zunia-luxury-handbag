# HERO — DOM ↔ 3D Contract (ZUNIA)

Owner: DOM/hero agent. The 3D agent owns `src/components/HandbagCanvas.jsx`,
`src/three/*`, `src/hooks/useScrollProgress.js`, `package.json`, `vite.config.js`.
This file records the contract both sides agreed on, so a future change on
either side has one place to check.

## Final contract (verified against the delivered 3D files, 2026-11-30)

The 3D agent delivered a **hybrid scene**: R3F `<Canvas>` (`HandbagCanvas.jsx`)
with vanilla Three.js parts inside (`SceneRig.jsx` — deterministic
`sampleKeys(t)` camera keyframes, `progressRef.current` read in `useFrame`).
Per Faizan's correction (2026-11-30) this hybrid is accepted: final result
matters, not the tool list. The DOM side needed **no API change** — the
contract below is exactly what `HandbagCanvas.jsx` documents and implements.

| Item | Contract |
|---|---|
| Scroll progress | `progressRef = useRef(0)` — a React ref whose **`.current` is a number 0..1**. Created in `App.jsx`, written only by the master GSAP ScrollTrigger in `Hero.jsx` (`onUpdate: progressRef.current = self.progress`), read by `SceneRig` in `useFrame` (`clamp01(progressRef.current ?? 0)`). No React state, no re-renders. |
| Pointer parallax | `pointerRef = useRef({ x: 0, y: 0 })` — normalised **-1..1**, both axes. Created in `App.jsx`; a `pointermove` listener writes a target, a rAF loop eases the ref toward it at 8%/frame (damped, never snapped). Mouse/pen only; touch scrolling leaves it alone. Skipped under `prefers-reduced-motion`. |
| Canvas props | `<HandbagCanvas progressRef={progressRef} pointerRef={pointerRef} sceneRef={sceneRef} />` — `colourway` left at its default `'champagne'`; the hero has no colourway UI (none is specced yet). |
| Imperative scene API | `sceneRef.current = { setProgress(v), getProgress(), setColourway(name), getColourway() }`, also exposed as `window.__zuniaScene` by the canvas. DOM side also exposes `window.__zunia = { getProgress(), getPointer() }` for QA/reel capture. |
| Canvas resolution | `Hero.jsx` resolves the canvas with `import.meta.glob('./HandbagCanvas.jsx', { eager: true })`. While the file is absent the hero renders the graceful placeholder (espresso gradient + gold ring, `.zunia-fallback`); once it lands, the next build picks it up with no DOM change. The canvas itself renders `.zunia-fallback` when WebGL is unavailable. |
| `useScrollProgress.js` | NOT used by the DOM side. It returns `useRef({ current: initial })` — a nested `{ current: { current: 0 } }` shape on first render — while the canvas reads `progress.current` as a plain number. `App.jsx` uses `useRef(0)` directly, which is the shape the canvas documents (`React ref { current: 0..1 }`). If the hook is ever adopted, its initial value must be fixed to match. |
| No `src/three/README.md` | None existed at DOM handoff; this file is the contract record instead. If the 3D agent adds one, reconcile it here. |

## Scroll / GSAP / Lenis — stability decision (Faizan correction, 2026-11-30)

**Kept: Lenis 1.3 + GSAP ScrollTrigger.** Lenis is declared in `package.json`
(`lenis ^1.3.0`) and wired the standard way — `new Lenis({ duration: 1.15,
smoothWheel: true })`, `lenis.on('scroll', ScrollTrigger.update)`,
`gsap.ticker.add((t) => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`.
Native scroll + ScrollTrigger would be equally reliable and is the
fallback, not the primary, because:

- Progress — the single source of truth — comes from **ScrollTrigger, not
  from Lenis**. `scrub: 1, ease: 'none'` on the master trigger makes
  progress a pure function of scroll position. If Lenis ever misbehaves,
  progress stays correct; only the smoothing feel degrades.
- Failure modes are covered: Lenis construction is in `try/catch`
  (failure → native scroll), Lenis is skipped entirely under
  `prefers-reduced-motion`, and the CTA scroll-to-end uses
  `lenis.scrollTo()` when Lenis exists, else native `window.scrollTo`
  smooth.
- `gsap.context()` + `ctx.revert()` is used for all GSAP setup
  (`@gsap/react` is not installed; the `useGSAP` hook is not used).

## Hero behaviour (locked)

- Scroll track: `400vh` wrapper, `100vh`/`100svh` sticky viewport.
- Copy (exact, do not change a word): wordmark `ZUNIA` (Italiana, tracked
  capitals, top bar left); headline `Beyond Elegance.` (Cormorant Garamond);
  subtitle `A timeless expression of modern luxury.` (Jost light); CTA
  `EXPLORE THE COLLECTION` (Jost 500, uppercase, letterspaced, gold outline
  button); top bar right `Collection — Coming soon` (plain text, no link);
  scroll cue `Scroll` + thin gold line; tagline `Carried in gold light.`
  (Cormorant italic, under the CTA).
- **No price anywhere in the hero.** The `Aurelle Tote — Rs 89,500` value is
  a placeholder from CREATIVE-DIRECTION.md and is deliberately not shown.
- CTA: smooth-scrolls within the hero track to its end (progress 1) with a
  subtle pulse. Never a dead link, never a 404 — no section exists yet.
- Text reveals: preloader (ZUNIA wordmark, ~1.1s, then reveals) → headline
  word-by-word line-mask reveal (clip-path, blur-to-sharp) → subtitle/CTA/
  tagline staggered fade-up. On scroll: headline holds early, fades to 15%
  opacity past t 0.7 (macro); subtitle/CTA/tagline leave by t 0.55; scroll
  hint gone by t 0.06. All damped via `scrub: 1`.
- `prefers-reduced-motion`: fades only — no Lenis, no pointer damping, no
  camera-driven text moves, preloader dismisses in ~250ms.
- Styling: Tailwind v4 `@theme` tokens in `src/index.css` (champagne
  `#C6A15B`, light gold `#E3C98F`, ivory `#F5EFE6`, espresso `#2E1F16`,
  soft black `#0E0C0A` + blush/bronze); film grain (SVG noise, 5% opacity),
  vignette, bottom-gradient scrim behind text only (never a black box);
  headline `clamp(3.4rem, 11vw, 8.5rem)`; CTA full-width on mobile.
- Fonts self-hosted via `@fontsource` (Cormorant Garamond 300/400/500 +
  400 italic, Italiana 400, Jost 300/400/500) — imported in `main.jsx`,
  never CDN. No invented prices/testimonials/heritage. No publish/deploy.

## Film addendum — 6-scene scroll film (2026-11-30, build on top of the SHIP hero)

The hero above is now Scene 1 of a 6-scene film, not a standalone page.
One master ScrollTrigger (this file's trigger, track now `900vh`),
one progress 0–1, one camera KEYS path (`SceneRig.jsx`).

| Scene | t range | What happens |
|---|---|---|
| S1 Approach | 0–0.16 | The SHIP hero path, retimed ×0.5 (poses identical). Hero copy exact; CTA scrolls to Scene 2 (progress ~0.17), not to the end. |
| S2 Rotation + light | 0.16–0.34 | Orbit continues; warm key rises 2.4→3.1, rim 90→150, env 0.75→0.95. Caption: "Light finds the gold." |
| S3 Macro | 0.34–0.50 | Around the product (grain / stitch / medallion / clasp); ends on the old hero closing frame (whole bag, strap apex in frame) at t=0.50. Caption: "Every stitch, considered." |
| S4 Environment | 0.50–0.66 | Arches + columns close in ~1.0, glow deepens, backdrop warms to espresso. Caption: "A room made of gold light." |
| S5 Craft | 0.66–0.82 | Second explode window (0.66→0.84), near-front angles ry < ~0.9. Caption: "Made to be opened." |
| S6 Collection | 0.82–1.00 | Pull-back to z 10.5; hero bag slides left as the Aurelle Tote, Nocturne (clutch, noir) + Voyage (hobo, espresso) grow in; selection brings one forward (z +1.4, ×1.07). Panel: names + placeholder prices (Rs 89,500 / 64,500 / 74,500) + WhatsApp TBD button (disabled, links nowhere). |

- **Headline fade (changed for the film):** the hero-era 15% ghost is gone — the headline now fades to **opacity 0 by t=0.16** (same beat as sub/CTA/tagline), because the ghost read as a watermark over the collection panel, and a slower fade left it overlapping the Scene 2 caption. Handoff to "Light finds the gold." (in 0.17–0.20) is clean.
- **Explode windows:** `explodeAt(t)` has two windows — hero (0.21→0.37, retimed) and S5 craft (0.66→0.84). Bag reassembled before the collection forms.
- **Selection plumbing:** `App.jsx` holds `selectedBag` state + `selectedRef` (read by the rig every frame); `window.__zuniaFilm = { selectBag, getSelected }` for QA. `HandbagCanvas` passes `selectedRef` through.
- **Google Flow clips:** `src/data/flowClips.js` manifest (all `available: false` until generated — see `FLOW-BRIEF.md`). Layers in `Hero.jsx` via `FlowClip.jsx`: hero ambient loop (S1, screen, ≤0.22), texture light-sweep (S4, screen, ≤0.28), craft scrub (S5 framed panel, scroll-driven currentTime). Clips are editorial/ambient/texture only — the 3D model is the only rotating product. While a clip is unavailable its layer does not render and no video request fires.
- **Reduced motion:** camera stays t=0, but scene captions + collection panel still fade by scroll (fades only), so the collection stays reachable.


- `src/App.jsx` — refs, Lenis wiring, pointer damping, preloader gate.
- `src/components/Hero.jsx` — scroll track, master ScrollTrigger, copy, CTA.
- `src/components/Preloader.jsx` — load veil, max ~1.2s + 1.6s hard fallback.
- `src/components/ScrollHint.jsx` — `Scroll` + animated gold line (CSS).
- `src/index.css` — Tailwind v4 tokens, grain, vignette, scrim, keyframes.
- `index.html` — title/meta only (theme-color `#0e0c0a`); `main.jsx` was
  already complete (all font imports) and was left untouched.

## Video-only film addendum (2026-12-01 — Faizan's direction)

"Sirf Flow video use kro scroll pr, 3D bag animation hata do."
The scroll film is now the Flow videos only:

- The 3D canvas is OUT of the film viewport. It lives in App's
  `.studio-canvas-layer` (fixed, z-0, first child of `<main>`),
  hidden by default and shown only while studio mode, the
  collection editorial, or the storytelling section is in view
  (index.css gates on `data-studio-mode` / `data-editorial` /
  `data-storytelling`). The film viewport is hidden under exactly
  the same three conditions, so the hero video can never bleed
  through the transparent stages.
- Hero loop = the hero, full-bleed, opacity 1, no blend, no mask.
  Its photographic tote is the only bag in the hero (no double
  bag — no 3D bag overlaps it). It dips out only for the Room
  window while the texture loop crossfades in.
- Texture loop = Scene 4 ("The Room") as its own full video moment.
- Craft macro = the dedicated pinned CraftPanel after the film
  (unchanged). Scene 5's caption is the lead-in.
- Caption windows now touch (Detail out ends 0.51, Room in starts
  0.50) so there is no dead gap where every caption reads 0.
- Reload blank frame: fixed by design — at every progress value at
  least one video layer is visible (hero dip 0.47–0.70, texture
  0.50–0.67 overlap); the unpainted 3D canvas that caused the black
  frame is no longer in the film. applyFilm(st.progress) still runs
  at mount, so a reload at any scroll position lands on the right
  layer.
- progressRef / pointerRef / sceneRef / window.__zuniaScene are
  UNCHANGED: the rig still reads progress (film mode at t=1 in the
  editorial) and the Studio + Storytelling still drive it through
  the same imperative API. SceneRig's film-pose code remains in
  the file but is never rendered during the film — the canvas is
  hidden then. The GLB (public/models/aurelle-tote.glb) stays in
  the repo; only the film's use of it is gone.
