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
 * VIDEO-ONLY FILM (2026-12-01, Faizan's direction: "sirf Flow
 * video use kro scroll pr, 3D bag animation hata do"): the scroll
 * film IS the Flow videos. The 3D scroll-film bag is gone — the
 * canvas lives only in App's .studio-canvas-layer (visible in
 * studio / editorial / storytelling modes), never in the film.
 * ROLES now:
 *  - hero-loop: THE hero — full-bleed background for Scenes 1–3
 *    and the Scene 5 lead-in + S6, opacity 1, no screen blend,
 *    no mask. Its photographic tote is the ONLY bag in the hero
 *    (no double bag — there is no 3D bag to overlap it). It dips
 *    out only for the Room window while the texture crossfades in.
 *  - texture-loop: Scene 4 ("The Room") as its OWN full video
 *    moment — full opacity, no blend, contrast filter + drift pan
 *    + scroll pan, so the band reads as light TRAVELLING across
 *    the leather in a 3-second idle look.
 *  - craft-scrub: DEDICATED PINNED panel (CraftPanel.jsx, right
 *    after the film) — scroll ONLY drives the playhead (seek-only,
 *    throttled ~12/s, drift >0.12s). Idle, the panel sits still
 *    on its frame, as a scrubbed panel should. Large and obvious,
 *    leather/stitch/medallion/clasp.
 *  - Old notes below are history: the mask/scale fixes for the
 *    double bag are obsolete — the 3D bag is out of the film, so
 *    there is nothing to mask against. Do NOT re-add a mask or a
 *    screen blend to the hero layer.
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
