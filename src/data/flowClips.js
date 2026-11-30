/**
 * Google Flow clips — manifest for the scroll film.
 *
 * STATUS: PENDING — no clips generated yet. Flow generation needs the
 * device browser signed in as faizanniaz369@gmail.com (50 free
 * credits/day); this VM session has no live-browser access and the VM
 * Flow sign-in is blocked, so the clips are generated separately —
 * see FLOW-BRIEF.md (project root) for the exact prompts, settings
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
 *    (screen blend, low opacity — moving gold light, not a new bag).
 *  - craft-scrub: Apple-style scroll-scrubbed macro plate in Scene 5
 *    (leather / stitching / clasp close-ups in a framed panel beside
 *    the 3D bag, never covering it).
 *  - texture-loop: light-sweep layer over the 3D scene in Scene 4
 *    (screen blend, low opacity — the room warming, not a new scene).
 */
export const FLOW_CLIPS = {
  heroLoop: {
    file: 'hero-ambient-loop.mp4',
    available: false,
    duration: 8,
    note: 'Scene 1 ambient loop — bag + gold architecture, slow drift.',
  },
  craftScrub: {
    file: 'craft-scrub.mp4',
    available: false,
    duration: 8,
    note: 'Scene 5 scroll-scrubbed macro — grain / stitching / clasp.',
  },
  textureLoop: {
    file: 'texture-light-sweep.mp4',
    available: false,
    duration: 8,
    note: 'Scene 4 light-sweep loop — gold light over dark leather.',
  },
}
