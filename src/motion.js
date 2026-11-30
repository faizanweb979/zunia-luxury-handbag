/**
 * ZUNIA — MOTION TOKENS (single source of truth, 2026-11-30 integrator).
 *
 * One motion language across hero / scroll film / studio / collection /
 * storytelling / order. Every GSAP tween and CSS transition in the site
 * uses these values (or a value documented as an intentional exception
 * next to it). Do not invent a new easing or duration inline — add it
 * here first so the language stays consistent.
 *
 * EASING FAMILY
 * - power3.out — the default entrance / reveal easing (content arriving).
 * - power4.out — the hero headline word-mask only (heavier, more cinematic).
 * - power2.inOut — short UI pulses and the preloader rule draw.
 * - none (linear) — scrubbed scroll-linked movement only (drift, film).
 * - cubic-bezier(0.22, 1, 0.36, 1) — magnetic CTA settle (CSS, see index.css).
 * - cubic-bezier(0.65, 0, 0.35, 1) — the scroll-hint line draw (CSS).
 *
 * TIMING SCALE (seconds)
 * - instant: 0 — mode cuts (studio-mode / editorial-mode hides). Deliberate:
 *   a 0.45 s fade never landed deterministically under SwiftShader, so the
 *   hide is an instant cut by design (see index.css D2 note).
 * - micro: 0.18–0.30 — button presses, chip hovers, focus changes.
 * - standard: 0.7–0.9 — sub-copy, CTA, tagline, camera preset blends (~0.9 s).
 * - reveal: 1.1–1.3 — section reveals (opacity + y 36) and stage-frame
 *   clip-path reveals (1.3 s, scale-from-inside 1.06).
 * - film: 1.15–1.8 — Lenis scroll duration (1.15) and scroll-to durations.
 *
 * STAGGER
 * - headline words: 0.12 s per word; hero intro beats at 0.05 / 0.55 / 0.7 / 0.85 / 1.05.
 *
 * PARALLAX / DEPTH (subtle, few percent only)
 * - App pointer damping: 8% per frame toward the target (never snaps).
 * - Stage tilt: ±7 px x / ±5 px y (14 px / 10 px total travel), desktop
 *   fine pointers only, eased by CSS transition on the tilt layer.
 * - Stage drift: ±3% yPercent, scrubbed against the scroll.
 *
 * PRELOADER: ~0.7 s veil (wordmark 0.35 s, rule 0.3 s, lift 0.25 s at 0.45 s)
 * — kept, not shortened: the first-2-seconds gate is the hero headline
 * arriving, and the veil is part of that beat.
 *
 * REDUCED MOTION (prefers-reduced-motion: reduce): no Lenis, no GSAP
 * reveals, no parallax, no magnetic CTAs, no auto-rotate — static
 * framed shots + fades only. Every section implements its own branch;
 * see Hero / Collection / Storytelling / Studio / WhatsApp CSS.
 */
export const MOTION = {
  ease: {
    reveal: 'power3.out',
    headline: 'power4.out',
    pulse: 'power2.inOut',
    scrub: 'none',
    magnetic: 'cubic-bezier(0.22, 1, 0.36, 1)',
  },
  duration: {
    micro: 0.25,
    standard: 0.8,
    reveal: 1.1,
    stageReveal: 1.3,
    cameraBlend: 0.9,
  },
  stagger: { headlineWord: 0.12 },
  pointerDamp: 0.08,
  tilt: { x: 14, y: 10 },
  driftPercent: 3,
  magneticMaxPx: 6,
}
