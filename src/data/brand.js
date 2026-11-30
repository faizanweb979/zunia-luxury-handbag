/**
 * ZUNIA brand storytelling copy — the single editable place for the
 * heritage & craft section (src/components/Storytelling.jsx).
 *
 * RULES (CREATIVE-DIRECTION.md §6 — "Heritage and craft"):
 * - Edit this file ONLY to change brand copy. Never invent facts here.
 * - No founding year, founder, origin, awards, material percentages
 *   or any other brand fact has been supplied — `facts` stays EMPTY
 *   by design until Faizan supplies a fact. An empty object renders
 *   nothing. A fact added here must come from Faizan, verbatim, and
 *   Storytelling.jsx must be updated deliberately to show it — never
 *   silently.
 * - No prices, no testimonials, no press logos, no star ratings.
 *
 * COPY BUDGET — the section's prose is the two locked lines below
 * plus ONE short neutral line (BRAND.line) about the design
 * language — nothing about how or where anything is made. The
 * per-moment titles are labels naming what the live 3D camera is
 * showing (grain, clasp, interior), not claims.
 */

export const BRAND = {
  name: 'ZUNIA',
  tagline: 'Carried in gold light.',
  headline: 'Crafted to Be Remembered.',
  supporting: 'Where timeless design meets modern elegance.',
  // The one neutral line: about the design language on the page —
  // three details, one light — not about manufacturing, materials,
  // origin or authenticity.
  line: 'Three details, held in the same gold light.',
}

/**
 * EMPTY BY DESIGN — see the header comment. Do not fill this in
 * from guesses, from other brands, or from "typical" luxury copy.
 * Faizan supplies brand facts; until then this stays {}.
 */
export const facts = {}

/**
 * The three live-3D macro moments. `preset` is the exact string
 * Storytelling.jsx passes to sceneRef.setPreset() — one of the 8
 * camera presets in src/three/SceneRig.jsx (verified against
 * src/components/HandbagCanvas.jsx). The camera tweens between
 * these presets as the moments scroll into view, so the "image
 * transitions" are the live 3D camera itself — no stills, no
 * second 3D runtime. `chip` is the on-stage label; `view` feeds
 * the stage's aria-label only.
 *
 * NOTE: in studio mode the rig re-centres the HERO bag (Aurelle)
 * and parks the trio, so every macro frames the hero bag in
 * whichever colourway the studio state currently holds — the
 * moments are about the house's details, not one bag's colours.
 */
export const STORY_MOMENTS = [
  {
    id: 'grain',
    preset: 'macro-stitching',
    num: '01',
    title: 'Grain & stitch',
    chip: 'Macro · Grain & stitch',
    view: 'grain and stitching on the front of the bag',
  },
  {
    id: 'clasp',
    preset: 'macro-clasp',
    num: '02',
    title: 'The clasp',
    chip: 'Macro · Clasp',
    view: 'gold clasp',
  },
  {
    id: 'interior',
    preset: 'interior',
    num: '03',
    title: 'Inside',
    chip: 'Macro · Interior',
    view: 'interior lining with the flap open',
  },
]
