/**
 * Google Flow clips — manifest for the scroll film.
 *
 * STATUS: GENERATED 2026-11-30 — all 3 clips landed, first roll each.
 * Generated in the device browser signed in as faizanniaz369@gmail.com
 * (Veo 3.1-Lite 720p, 10 credits per clip, 30 total, 20 remaining of
 * 50/day; Flow's panel says credits refresh daily at 3:28 PM).
 * See FLOW-BRIEF.md (project root) for the exact prompts, settings
 * and credit log, and site/qa/film/flow-credits-log.md for status.
 *
 * HOW TO LAND A CLIP: (1) generate per FLOW-BRIEF.md, (2) compress
 * with ffmpeg to <2MB MP4 (and WebM where it helps), (3) drop the
 * file in site/public/video/ under the exact `file` name below,
 * (4) flip that clip's `available` to true here, (5) rebuild + re-QA.
 *
 * WHY A FLAG INSTEAD OF A RUNTIME PROBE: the film must never fire a
 * 404 for a clip that does not exist yet (QA gate: zero failed
 * requests). While `available` is false the layer does not render
 * at all and the film is pure 3D — the fallback is the film itself.
 *
 * ROLES (Flow clips are editorial / ambient / texture ONLY — the 3D
 * model is the only thing that rotates; a Flow clip must never stand
 * in for the rotating product):
 *  - hero-loop: ambient drift layer over the 3D hero in Scene 1 only
 *    (screen blend, opacity 0.5 + feathered centre mask — the
 *    mask hides the video's own photographic tote over the centre
 *    where the 3D bag sits, so there is ONE bag; gold arches,
 *    light and dust at the edges stay visible and clearly playing).
 *  - craft-scrub: HYBRID macro plate in Scene 5 — scroll scrubs it
 *    and it plays forward whenever the user sits idle in the scene
 *    (a scrub-only video is frozen when idle and reads as a still).
 *    Scrub seeks fire on ACCUMULATED scroll delta (per-frame deltas
 *    under ScrollTrigger's scrub lag never crossed the old
 *    threshold) — a 0.25-page scroll now visibly jumps the frame.
 *    Framed panel beside the 3D bag, never covering it.
 *  - texture-loop: light-sweep layer over the 3D scene in Scene 4
 *    (screen blend, opacity 0.8 + contrast(1.3) filter — the sweep
 *    band must read as light travelling across the leather, not a
 *    slow glow shift).
 */
export const FLOW_CLIPS = {
  heroLoop: {
    file: 'hero-ambient-loop.mp4',
    available: true,
    duration: 8,
    note: 'Scene 1 ambient loop — bag + gold architecture, slow drift.',
  },
  craftScrub: {
    file: 'craft-scrub.mp4',
    available: true,
    duration: 8,
    note: 'Scene 5 scroll-scrubbed macro — grain / stitching / clasp.',
  },
  textureLoop: {
    file: 'texture-light-sweep.mp4',
    available: true,
    duration: 8,
    note: 'Scene 4 light-sweep loop — gold light over dark leather.',
  },
}
