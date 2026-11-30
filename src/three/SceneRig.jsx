import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import Handbag, { VARIANT_FLOOR_OFFSET } from './Handbag.jsx'
import Environment from './Environment.jsx'
import { prefersReducedMotion } from './webgl.js'

/**
 * SceneRig — camera film + lighting + environment, all driven by a
 * single scroll progress t in [0,1] (ONE master ScrollTrigger in
 * Hero.jsx; Lenis smooth scroll; the camera is a pure function of t,
 * damped toward its target, never snapped).
 *
 * FILM MAP (6 scenes, one continuous move — boundaries are keys on
 * this single path, never cuts):
 *   S1  t 0.00–0.16  Approach — wide hero, slow dolly in (hero opening,
 *                      kept exactly: the SHIP hero KEYS, retimed ×0.5)
 *   S2  t 0.16–0.34  Rotation + light shift — orbit, warm key rises,
 *                      rim strengthens, env mood warms
 *   S3  t 0.34–0.50  Macro — around the product: grain, stitch dashes,
 *                      domed medallion / clasp (hero closing frame
 *                      at t=0.50 = the old t=1.0 frame, whole bag)
 *   S4  t 0.50–0.66  Environment — arches close in, backdrop warms,
 *                      glow deepens; the bag stays, the world changes
 *   S5  t 0.66–0.82  Craft — second explode window (hinge-open flap,
 *                      lining, hardware macro), near-front angles
 *                      (ry < ~0.9, as fixed in the hero)
 *   S6  t 0.82–1.00  Collection — pull back wide; the hero bag slides
 *                      left into its slot as the Aurelle Tote while
 *                      Nocturne (clutch, noir) and Voyage (hobo,
 *                      espresso) grow in beside it. Selecting one
 *                      brings it forward (selectedRef; z +1.4 desktop
 *                      / +0.7 portrait, ×1.07) — damped, never snapped.
 *                      After the film ends, selecting a NON-trio bag
 *                      (Ombeline / Thaïs / Lunelle, C2 editorial
 *                      follow) parks the trio out and brings THAT bag
 *                      forward large in the hero slot, at its
 *                      per-bag fit (EDITORIAL_FOLLOW_FIT) — same
 *                      damped-visibility mechanism as the studio
 *                      hero slot (D6).
 *
 * Explode factor e is a pure function of t: window 1 is the hero
 * window retimed (0.21→0.37), window 2 is the S5 craft window
 * (0.66→0.84). Written into `explodeRef` for <Handbag />.
 *
 * INTERACTIVE STUDIO (see the STUDIO block below COLLECTION_BAGS):
 * `studioRef` (from HandbagCanvas) switches this same rig into a
 * user-driven orbit mode — drag/inertia, wheel/pinch zoom, 8 camera
 * presets, studio lighting presets + intensity slider. The film is
 * parked while the studio is active and blends back on exit.
 * `hardware` / `finish` props drive the hero bag's LIVE material
 * swaps (silver hardware, suede/matte/glossy leather).
 */

const KEYS = [
  // ---- S1–S3: the SHIP hero path, retimed ×0.5 (poses identical,
  // only their t positions moved — the hero opening is untouched) ----
  { t: 0.0, pos: [0, 0.3, 8.4], tgt: [0, 0, 0], ry: -0.32, rx: 0.04 },
  { t: 0.075, pos: [1.3, 0.55, 7.6], tgt: [0, 0, 0], ry: 0.18, rx: 0.03 },
  { t: 0.15, pos: [3.1, 0.8, 6.4], tgt: [0, 0.05, 0], ry: 0.85, rx: 0.02 },
  { t: 0.225, pos: [-2.6, 0.7, 6.9], tgt: [0, 0.1, 0], ry: 0.85, rx: 0.0 },
  { t: 0.275, pos: [-1.4, 0.9, 6.2], tgt: [0, 0.25, 0], ry: 0.7, rx: -0.1 },
  { t: 0.325, pos: [0.6, 0.7, 5.4], tgt: [0, 0.3, 0], ry: 0.15, rx: -0.08 },
  { t: 0.4, pos: [0.7, 0.5, 5.2], tgt: [0.1, 0.3, 0], ry: -0.18, rx: 0.02 },
  // Old closing frame (F-2 fix: z=6.5 + tgt y 0.3 puts the strap apex
  // ~60px inside the frame; top edge ≈2.66 vs apex ≈2.39). Now the
  // S3/S4 join — the camera pauses here in spirit, then S4 moves on.
  { t: 0.45, pos: [0.3, 0.35, 6.2], tgt: [0, 0.25, 0], ry: -0.15, rx: 0.03 },
  { t: 0.5, pos: [0, 0.3, 6.5], tgt: [0, 0.3, 0], ry: -0.15, rx: 0.03 },
  // ---- S4: environment deepens — orbit out, wider, arches close ----
  { t: 0.58, pos: [2.2, 0.9, 7.2], tgt: [0, 0.4, 0], ry: 0.45, rx: 0.0 },
  { t: 0.66, pos: [0, 0.6, 7.8], tgt: [0, 0.3, 0], ry: -0.1, rx: 0.02 },
  // ---- S5: craft — approach again, near-front, explode window ----
  { t: 0.74, pos: [-1.2, 0.8, 5.6], tgt: [0, 0.25, 0], ry: 0.55, rx: -0.05 },
  { t: 0.82, pos: [0.4, 0.5, 5.0], tgt: [0, 0.3, 0], ry: 0.1, rx: 0.0 },
  // ---- S6: collection — long pull-back to the wide trio frame ----
  { t: 0.9, pos: [0, 0.8, 9.5], tgt: [0, 0.3, 0], ry: -0.12, rx: 0.02 },
  { t: 1.0, pos: [0, 0.6, 10.5], tgt: [0, 0.2, 0], ry: -0.1, rx: 0.02 },
]

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (x) => {
  x = clamp01(x)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
const lerp = (a, b, x) => a + (b - a) * x

export function sampleKeys(t) {
  if (t <= KEYS[0].t) return { ...KEYS[0] }
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i]
    const b = KEYS[i + 1]
    if (t >= a.t && t <= b.t) {
      const s = smooth((t - a.t) / (b.t - a.t))
      return {
        pos: a.pos.map((v, k) => lerp(v, b.pos[k], s)),
        tgt: a.tgt.map((v, k) => lerp(v, b.tgt[k], s)),
        ry: lerp(a.ry, b.ry, s),
        rx: lerp(a.rx, b.rx, s),
      }
    }
  }
  return { ...KEYS[KEYS.length - 1] }
}

/** Craft/explode windows as a pure function of t (two windows). */
export function explodeAt(t) {
  // Window 1 — hero explode, retimed ×0.5 from 0.42→0.74.
  const w1 = smooth((t - 0.21) / 0.065) * (1 - smooth((t - 0.32) / 0.05))
  // Window 2 — S5 craft: rise 0.66→0.72, hold, fall 0.78→0.84
  // (bag reassembled before the collection pull-back).
  const w2 = smooth((t - 0.66) / 0.06) * (1 - smooth((t - 0.78) / 0.06))
  return Math.min(1, Math.max(w1, w2))
}

/** S2 light shift 0→1 across the rotation scene. */
export function lightShiftAt(t) {
  return smooth((t - 0.16) / 0.18)
}

/** S4 environment deepening 0→1. */
export function envCloseAt(t) {
  return smooth((t - 0.5) / 0.16)
}

/** S6 collection appear 0→1. */
export function collectionAt(t) {
  return smooth((t - 0.82) / 0.08)
}

/** The collection set. The hero bag IS the Aurelle (left slot);
 * Nocturne + Voyage are variant instances of the same rig. */
export const COLLECTION_BAGS = [
  { id: 'aurelle', name: 'Aurelle Tote', variant: 'tote', colourway: 'champagne' },
  { id: 'nocturne', name: 'Nocturne Clutch', variant: 'clutch', colourway: 'noir' },
  { id: 'voyage', name: 'Voyage Hobo', variant: 'hobo', colourway: 'espresso' },
]

/** Editorial follow (C2 fix) — the three bags with NO S6 trio slot.
 * The film's S6 trio stays Aurelle / Nocturne / Voyage, but when the
 * editorial scrolls one of these three into view it selects that bag
 * and the FILM rig must bring THAT bag forward large, not repeat the
 * trio. The mechanism is the D6 studio hero slot: the hero slot
 * already carries all six silhouettes, each in its own group with a
 * damped per-bag visibility (heroVisRef) — the follow reuses it in
 * film mode, gated on the collection appear (0 before S6, so the
 * hero S1–S5 stays the Aurelle tote) and crossfaded with a damped
 * follow amount, so the trio parks out and the selected variant
 * grows in centred, large. Same material / colourway / hardware /
 * finish API per bag: the follow variants live in the hero slot, so
 * they wear the live colourway / hardware / finish like the tote. */
export const EDITORIAL_FOLLOW_BAGS = [
  { id: 'ombeline', name: 'Ombeline Top-Handle', variant: 'tophandle', colourway: 'champagne' },
  { id: 'thais', name: 'Thaïs Crossbody', variant: 'crossbody', colourway: 'espresso' },
  { id: 'lunelle', name: 'Lunelle Mini', variant: 'mini', colourway: 'noir' },
]

/** Hero-slot variant key per bag id (the follow's visibility target). */
export const HERO_VARIANT_BY_BAG = {
  aurelle: 'tote',
  nocturne: 'clutch',
  voyage: 'hobo',
  ombeline: 'tophandle',
  thais: 'crossbody',
  lunelle: 'mini',
}

const EDITORIAL_FOLLOW_IDS = new Set(EDITORIAL_FOLLOW_BAGS.map((b) => b.id))

/** Per-bag follow framing for the editorial stage (film mode only —
 * the S6 trio follow and the studio presets are untouched, see the
 * useFrame notes). Scale is the hero-slot scale while followed, fwd
 * the forward step toward the camera, y a vertical nudge:
 * - lunelle: the mini is 0.62 uniform, so ~1/3 frame height at
 *   scale 1 — 1.9 brings it to ~45% frame height, whole and large.
 * - ombeline: boxy and short (no strap, top ~0.8 world) — 1.75
 *   brings it to ~47% frame height; y +0.15 lifts its feet off
 *   the bottom edge it was tight against.
 * - thais: flat by design (slim body, long strap) — 1.05 left the
 *   body at ~22% frame height, reading small next to the other
 *   follows, so 1.3 (body ~28% frame height, ~30% frame width);
 *   the strap apex at 1.3 sits ~64 px inside the top edge, and
 *   y −0.05 gives it a touch more headroom. */
export const EDITORIAL_FOLLOW_FIT = {
  ombeline: { scale: 1.75, fwd: 1.0, y: 0.15 },
  thais: { scale: 1.3, fwd: 1.0, y: -0.05 },
  lunelle: { scale: 1.9, fwd: 1.0, y: 0.12 },
}

/* ==================================================================
 * INTERACTIVE STUDIO — one Canvas / one scene with the hero + film.
 * The studio is a MODE of this same rig, not a second runtime:
 *   film   — the SHIP scroll film: t drives KEYS, lights, explode.
 *   studio — the scroll camera is PARKED (t frozen at its entry
 *            value) and the user drives an orbit camera instead.
 * Entering studio captures the live film pose as the orbit start,
 * so there is no jump; leaving blends back to the film pose
 * (blend 1 -> 0 over ~0.9 s) while t damps back to live scroll.
 * In studio the hero bag is re-centred (the S6 trio parks out —
 * siblings shrink away, hero slot returns to x 0, scale 1) so the
 * presets frame the one bag they were designed for.
 *
 * All studio state lives in ONE mutable object (createStudioState),
 * created by HandbagCanvas and passed in as `studioRef`. The DOM
 * agent drives it only through the imperative API on
 * window.__zuniaScene / sceneRef — never by mutating this object.
 * No React state changes per frame anywhere in the studio path.
 * ================================================================== */

const ORBIT_MIN_RADIUS = 2.4 // bag front ~z 0.65 + near plane: never clips
const ORBIT_MAX_RADIUS = 12 // film pull-back is 10.5: never flies away
const ORBIT_MIN_PHI = 0.15 // never exactly top-down / under the floor
const ORBIT_MAX_PHI = 1.62
const AUTO_ROTATE_IDLE_MS = 15000 // D7: presets hold — see useFrame
const AUTO_ROTATE_SPEED = 0.15 // rad/s — one slow turn in ~42 s
const PRESET_TWEEN_MS = 900

/** Camera presets — spherical orbit around the bag. theta 0 = front
 * (+z), phi measured from +y (1.45 ≈ eye level), target = look-at. */
export const CAMERA_PRESETS = {
  front: { label: 'Front', theta: 0, phi: 1.45, radius: 6.5, target: [0, 0.3, 0], flapOpen: 0 },
  'three-quarter': { label: '3/4', theta: 0.7, phi: 1.42, radius: 6.0, target: [0, 0.3, 0], flapOpen: 0 },
  side: { label: 'Side', theta: Math.PI / 2, phi: 1.45, radius: 6.0, target: [0, 0.3, 0], flapOpen: 0 },
  back: { label: 'Back', theta: Math.PI, phi: 1.45, radius: 6.5, target: [0, 0.3, 0], flapOpen: 0 },
  top: { label: 'Top', theta: 0, phi: 0.32, radius: 7.5, target: [0, 0, 0], flapOpen: 0 },
  'macro-clasp': { label: 'Macro clasp', theta: 0.12, phi: 1.38, radius: 3.1, target: [0, 0.22, 0.55], flapOpen: 0 },
  'macro-stitching': { label: 'Macro stitching', theta: -0.35, phi: 1.32, radius: 3.3, target: [0, -0.05, 0.5], flapOpen: 0 },
  // D4 (round 2): phi 0.55 still left the open flap's face nearly
  // head-on to the camera — the flap rotates toward a front-high
  // camera as it opens, so its face tracks the sightline. The fix
  // is a near-overhead camera: phi 0.30 (~73° elevation) looks
  // straight down into the opening, so the flap (face normal ~35°
  // elevation at flapOpen 0.6) reads as a foreshortened band at the
  // front edge instead of filling the frame, and the dark lining
  // cavity reads behind it. Radius 6.0 keeps the whole bag in frame.
  interior: { label: 'Interior', theta: 0, phi: 0.3, radius: 6.0, target: [0, 0.2, 0], flapOpen: 0.6 },
}

export const CAMERA_PRESET_NAMES = Object.keys(CAMERA_PRESETS)

/** Where the camera goes when a part changes (studio only): leather
 * (colourway) -> macro on the body grain; hardware -> clasp close-up.
 * After the move, control returns to the user — no auto-return. */
export const FOCUS_POSES = {
  leather: { theta: 0.15, phi: 1.35, radius: 3.0, target: [0, -0.2, 0.55], flapOpen: 0 },
  hardware: { theta: 0.12, phi: 1.38, radius: 3.1, target: [0, 0.22, 0.55], flapOpen: 0 },
}

/** Studio lighting presets — base intensities (before the 0.5–1.5x
 * slider multiplier) for key / rim / warm spot / front wash / fill,
 * plus the light colours and env intensity. These REPLACE the film
 * light function while in studio mode; film values resume on exit. */
export const LIGHTING_PRESETS = {
  warm: {
    label: 'Studio Warm',
    key: 2.4, rim: 90, warm: 140, wash: 10, fill: 6, env: 0.75,
    keyColor: 0xffe8c0, rimColor: 0xf5efe6, warmColor: 0xe3c98f, washColor: 0xffe0ae,
  },
  evening: {
    label: 'Evening',
    key: 1.4, rim: 160, warm: 110, wash: 6, fill: 3, env: 0.55,
    keyColor: 0xffbe78, rimColor: 0xffe9c4, warmColor: 0xd9a75f, washColor: 0xffc890,
  },
  daylight: {
    label: 'Daylight',
    key: 3.4, rim: 60, warm: 90, wash: 14, fill: 9, env: 1.05,
    keyColor: 0xfff2e0, rimColor: 0xffffff, warmColor: 0xf5efe6, washColor: 0xffffff,
  },
}

export const LIGHTING_PRESET_NAMES = Object.keys(LIGHTING_PRESETS)

/** Accept 'Front', 'front', '3/4', 'three quarter', 'macro clasp'…
 * — anything the DOM agent might reasonably pass. */
export function normalizePresetName(name) {
  if (typeof name !== 'string') return ''
  const n = name.toLowerCase().trim().replace(/[_\s]+/g, '-').replace(/\//g, '')
  if (n === '34' || n === 'threequarter') return 'three-quarter'
  if (n === 'macroclasp') return 'macro-clasp'
  if (n === 'macrostitching') return 'macro-stitching'
  return n
}

export function createStudioState() {
  return {
    mode: 'film', // 'film' | 'studio'
    orbit: { theta: 0, phi: 1.45, radius: 6.5, target: [0, 0.3, 0] },
    vel: { theta: 0, phi: 0 }, // inertia, rad/s — decays with friction
    dragging: false,
    lastInteract: 0, // performance.now() ms of last user input
    tween: null, // { from, to, dTheta, start, dur } or null
    pendingPreset: null, // preset to tween to once orbit is initialised
    pendingFocus: null, // 'leather' | 'hardware' focus, same deferral
    needsOrbitInit: false, // capture the live film pose as orbit start
    blend: 0, // 0 = film camera, 1 = studio camera (damped both ways)
    preset: null, // last preset applied; null after a manual orbit
    flapOpen: 0, // target 0..1 (interior preset)
    flapOpenCurrent: 0, // damped value actually applied to the flap
    lighting: 'warm',
    lightIntensity: 1, // slider 0.5..1.5
  }
}

const easePower3InOut = (x) => {
  x = clamp01(x)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

const wrapAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/** Start a damped camera tween (~0.9 s, power3.inOut) to an orbit
 * pose. `to` is a preset / focus pose { theta, phi, radius, target,
 * flapOpen }. Cancels inertia; user drag cancels the tween. */
export function startOrbitTween(studio, to, durMs = PRESET_TWEEN_MS) {
  const o = studio.orbit
  studio.tween = {
    from: { theta: o.theta, phi: o.phi, radius: o.radius, target: [...o.target] },
    to: { theta: to.theta, phi: to.phi, radius: to.radius, target: [...to.target] },
    dTheta: wrapAngle(to.theta - o.theta),
    start: performance.now(),
    dur: Math.max(1, durMs),
  }
  studio.vel.theta = 0
  studio.vel.phi = 0
  studio.lastInteract = performance.now()
  if (typeof to.flapOpen === 'number') studio.flapOpen = clamp01(to.flapOpen)
}

/** Spherical orbit -> world position (radius already fit-scaled). */
function orbitPosition(orbit, radius) {
  const { theta, phi, target } = orbit
  const sp = Math.sin(phi)
  return [
    target[0] + radius * sp * Math.sin(theta),
    target[1] + radius * Math.cos(phi),
    target[2] + radius * sp * Math.cos(theta),
  ]
}

/** World camera pose -> orbit state (entry capture: no jump). */
function orbitFromPose(pos, tgt) {
  const dx = pos[0] - tgt[0]
  const dy = pos[1] - tgt[1]
  const dz = pos[2] - tgt[2]
  const r = Math.max(0.001, Math.hypot(dx, dy, dz))
  return {
    theta: Math.atan2(dx, dz),
    phi: Math.min(ORBIT_MAX_PHI, Math.max(ORBIT_MIN_PHI, Math.acos(Math.min(1, Math.max(-1, dy / r))))),
    radius: Math.min(ORBIT_MAX_RADIUS, Math.max(ORBIT_MIN_RADIUS, r)),
    target: [...tgt],
  }
}

const BG_COLD = new THREE.Color(0x0e0c0a)
const BG_WARM = new THREE.Color(0x241811)
// Scratch colour for damped light-colour lerps (no allocation/frame).
const _tmpColor = new THREE.Color()

export default function SceneRig({ progressRef, pointerRef, colourway, selectedRef, studioRef, hardware = 'gold', finish = 'premium' }) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)

  const productRef = useRef()
  const heroSlotRef = useRef()
  // D6: the studio hero slot carries ALL SIX silhouettes (tote
  // GLB + clutch/hobo/top-handle/crossbody/mini procedural), each in
  // its own group whose scale is driven per frame below — film
  // always shows the tote, studio shows the SELECTED bag, all
  // wearing the same live colourway / hardware / finish. The S6
  // trio slots stay film-only (Aurelle / Nocturne / Voyage).
  const heroToteRef = useRef()
  const heroClutchRef = useRef()
  const heroHoboRef = useRef()
  const heroTopHandleRef = useRef()
  const heroCrossbodyRef = useRef()
  const heroMiniRef = useRef()
  const heroVisRef = useRef({ tote: 1, clutch: 0, hobo: 0, tophandle: 0, crossbody: 0, mini: 0 })
  const nocturneRef = useRef()
  const voyageRef = useRef()
  const explodeRef = useRef(0)
  const flapOpenRef = useRef(0)
  const tRef = useRef(0)
  const pointerDamped = useRef({ x: 0, y: 0 })
  const reduced = useMemo(() => prefersReducedMotion(), [])
  // Shared film state for <Environment /> (arches close-in, glow):
  // written here every frame, read there — no React state.
  const filmRef = useRef({ t: 0, envClose: 0, appear: 0 })
  // Per-slot selection amounts, damped (1 = brought forward).
  const selRef = useRef({ aurelle: 1, nocturne: 0, voyage: 0 })
  // C2 editorial follow amount, damped (1 = a non-trio bag is
  // followed large in the film; 0 = the S6 trio / hero as SHIP).
  const followRef = useRef(0)
  // Light refs for the S2 shift (intensity is a function of t).
  const keyRef = useRef()
  const rimRef = useRef()
  const warmRef = useRef()
  const washRef = useRef()
  const fillRef = useRef()
  // Damped live light state — intensities AND colours ease toward
  // their targets every frame, so film <-> studio lighting changes
  // and the intensity slider never snap. Initialised to the film
  // t=0 rig so the first frame is identical to the SHIP hero.
  const lightCur = useRef({
    key: 2.4, rim: 90, warm: 140, wash: 10, fill: 6, env: 0.75,
    keyColor: new THREE.Color(0xffe8c0),
    rimColor: new THREE.Color(0xf5efe6),
    warmColor: new THREE.Color(0xe3c98f),
    washColor: new THREE.Color(0xffe0ae),
  })
  // Live debug handle for QA / reel capture (no React state):
  // window.__zuniaDebug = { t, explode, cam: [x, y, z], mode, preset,
  //   lighting, hardware, finish, orbit: [theta, phi, radius] }
  const debugRef = useRef({ t: 0, explode: 0, cam: [0, 0, 0], mode: 'film', preset: null, lighting: 'warm', hardware: 'gold', finish: 'premium', orbit: [0, 1.45, 6.5], selected: 'aurelle', follow: 0 })
  // Studio input bookkeeping (pointers on the canvas element).
  const pointersRef = useRef(new Map())
  const lastPointerRef = useRef({ x: 0, y: 0, time: 0 })
  const pinchDistRef = useRef(0)
  const prevStudioModeRef = useRef('film')

  // RoomEnvironment PMREM — warm studio reflections for gold/leather.
  // Never used as the background: the backdrop is the gradient wall.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.75
    scene.background = new THREE.Color(0x0e0c0a)
    scene.fog = new THREE.Fog(0x0e0c0a, 12, 26)
    return () => {
      pmrem.dispose()
    }
  }, [gl, scene])

  // ---- Studio input: drag orbit + wheel/pinch zoom, canvas only.
  // Listeners are attached once and gate on studio mode, so in film
  // mode the wheel scrolls the page exactly as before (never
  // preventDefault'd) and drags do nothing. Touch drag needs
  // touch-action none — set on the canvas element only while the
  // studio is active (see useFrame mode-change block).
  useEffect(() => {
    const el = gl.domElement
    const studio = studioRef?.current
    if (!el || !studio) return undefined
    const pointers = pointersRef.current
    const clampRadius = (r) => Math.min(ORBIT_MAX_RADIUS, Math.max(ORBIT_MIN_RADIUS, r))

    const onPointerDown = (e) => {
      if (studio.mode !== 'studio') return
      el.setPointerCapture?.(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinchDistRef.current = Math.hypot(a.x - b.x, a.y - b.y)
        studio.dragging = false // pinch takes over from rotate
        return
      }
      studio.dragging = true
      studio.tween = null // user takes over from any preset tween
      studio.preset = null // manual orbit: no preset applies any more
      studio.vel.theta = 0
      studio.vel.phi = 0
      lastPointerRef.current = { x: e.clientX, y: e.clientY, time: performance.now() }
      studio.lastInteract = performance.now()
    }
    const onPointerMove = (e) => {
      if (studio.mode !== 'studio' || !pointers.has(e.pointerId)) return
      const prev = pointers.get(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const now = performance.now()
      studio.lastInteract = now
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinchDistRef.current > 0 && dist > 0) {
          studio.orbit.radius = clampRadius(studio.orbit.radius * (pinchDistRef.current / dist))
          studio.preset = null
        }
        pinchDistRef.current = dist
        return
      }
      if (!studio.dragging) return
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      const dtMs = Math.max(1, now - lastPointerRef.current.time)
      const dTheta = -dx * 0.005
      const dPhi = -dy * 0.005
      // Smoothed angular velocity (rad/s) for the inertia release.
      studio.vel.theta = studio.vel.theta * 0.7 + (dTheta / dtMs) * 1000 * 0.3
      studio.vel.phi = studio.vel.phi * 0.7 + (dPhi / dtMs) * 1000 * 0.3
      studio.orbit.theta += dTheta
      studio.orbit.phi = Math.min(ORBIT_MAX_PHI, Math.max(ORBIT_MIN_PHI, studio.orbit.phi + dPhi))
      studio.preset = null
      lastPointerRef.current = { x: e.clientX, y: e.clientY, time: now }
    }
    const endPointer = (e) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinchDistRef.current = 0
      if (pointers.size === 1) {
        // One finger left after a pinch: resume rotating from it.
        const [p] = [...pointers.values()]
        lastPointerRef.current = { x: p.x, y: p.y, time: performance.now() }
        studio.dragging = true
      } else if (pointers.size === 0) {
        studio.dragging = false
        if (reduced) {
          studio.vel.theta = 0
          studio.vel.phi = 0
        }
      }
      studio.lastInteract = performance.now()
    }
    const onWheel = (e) => {
      if (studio.mode !== 'studio') return // film mode: page scrolls
      e.preventDefault()
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      studio.orbit.radius = clampRadius(studio.orbit.radius * Math.exp(delta * 0.001))
      studio.tween = null
      studio.preset = null
      studio.lastInteract = performance.now()
    }
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endPointer)
    el.addEventListener('pointercancel', endPointer)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endPointer)
      el.removeEventListener('pointercancel', endPointer)
      el.removeEventListener('wheel', onWheel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, studioRef, reduced])

  // Portrait fit: pull the camera back on narrow screens like VANTA.
  const fit = useMemo(() => {
    const a = size.width / Math.max(1, size.height)
    return a >= 1.15 ? 1 : a >= 0.85 ? 1.2 : a >= 0.65 ? 1.45 : 1.68
  }, [size])
  // Collection spacing/scale by aspect: the trio must fit the frame
  // width on phones too (half-width at t=1.0 on a 390px phone is
  // ~2.8 world units). The selected bag's forward step also shrinks
  // on portrait — at 1.4 the forward bag's outer edge left the frame
  // (film-phone-p1: Aurelle cropped at the left edge).
  const trio = useMemo(() => {
    const a = size.width / Math.max(1, size.height)
    if (a >= 1.15) return { spread: 2.6, scale: 1, fwd: 1.4 }
    if (a >= 0.85) return { spread: 2.2, scale: 0.9, fwd: 1.4 }
    return { spread: 1.6, scale: 0.78, fwd: 0.7 }
  }, [size])

  useFrame((state, dt) => {
    const studio = studioRef?.current
    const inStudio = studio?.mode === 'studio'
    // Reduced motion: static framed shot, no idle, no parallax.
    // dt clamp 0.1 (not 0.05): at very low frame rates (SwiftShader
    // ~1-2fps in headless QA) a 0.05 clamp makes damping converge
    // ~10x slower than wall-clock; 0.1 is still unconditionally
    // stable for MathUtils.damp and converges twice as fast there.
    // On a real 60fps browser dt is ~0.016, so this changes nothing.
    const step = Math.min(dt, 0.1)
    // STUDIO: the scroll camera is PARKED — t stays at its entry
    // value, the film (explode, lights, collection) holds still.
    // FILM: t damps toward live scroll progress exactly as SHIP.
    const target = progressRef ? clamp01(progressRef.current ?? 0) : 0
    const t = reduced ? 0 : inStudio ? tRef.current : THREE.MathUtils.damp(tRef.current, target, 3.5, step)
    tRef.current = t
    explodeRef.current = explodeAt(t)
    const lightShift = lightShiftAt(t)
    const envClose = envCloseAt(t)
    const appear = collectionAt(t)
    const fr = filmRef.current
    fr.t = t
    fr.envClose = envClose
    fr.appear = appear

    const k = sampleKeys(t)
    const time = state.clock.elapsedTime

    // Pointer parallax — damped, never snapped. Studio orbit owns
    // the pointer, so parallax eases to zero in studio mode.
    const px = !inStudio && pointerRef ? pointerRef.current?.x ?? 0 : 0
    const py = !inStudio && pointerRef ? pointerRef.current?.y ?? 0 : 0
    const pd = pointerDamped.current
    if (reduced) {
      pd.x = 0
      pd.y = 0
    } else {
      pd.x = THREE.MathUtils.damp(pd.x, px, 3, step)
      pd.y = THREE.MathUtils.damp(pd.y, py, 3, step)
    }

    // ---- Film camera pose (always computed — it is the blend end) --
    const filmPos = [k.pos[0] + pd.x * 0.3, k.pos[1] - pd.y * 0.18, k.pos[2] * fit]
    const filmTgt = [k.tgt[0] + pd.x * 0.1, k.tgt[1] - pd.y * 0.06, k.tgt[2]]

    // ---- Studio orbit (only meaningful while blend > 0) ------------
    let camPos = filmPos
    let camTgt = filmTgt
    if (studio) {
      // Mode-change housekeeping: touch-action + cursor on the canvas.
      if (prevStudioModeRef.current !== studio.mode) {
        prevStudioModeRef.current = studio.mode
        gl.domElement.style.touchAction = studio.mode === 'studio' ? 'none' : ''
        gl.domElement.style.cursor = studio.mode === 'studio' ? 'grab' : ''
      }
      // Entering studio: capture the LIVE film pose as the orbit
      // start, so the first studio frame is the film frame — no jump.
      if (studio.needsOrbitInit) {
        studio.needsOrbitInit = false
        const o = orbitFromPose(filmPos, filmTgt)
        // The film pose already includes the portrait fit; store the
        // un-fitted radius so the orbit math stays aspect-clean.
        o.radius = Math.min(ORBIT_MAX_RADIUS, Math.max(ORBIT_MIN_RADIUS, o.radius / fit))
        studio.orbit = o
        studio.vel.theta = 0
        studio.vel.phi = 0
        studio.lastInteract = performance.now()
      }
      // Preset requested before the orbit existed (setPreset while
      // still in film mode): tween now that the orbit is live.
      if (studio.pendingPreset) {
        const pendingName = studio.pendingPreset
        const p = CAMERA_PRESETS[pendingName]
        studio.pendingPreset = null
        if (p) {
          studio.preset = pendingName
          startOrbitTween(studio, p)
        }
      }
      // Same deferral for a part-focus requested before the orbit
      // existed (setColourway/setHardware right after entering).
      if (studio.pendingFocus) {
        const pose = FOCUS_POSES[studio.pendingFocus]
        studio.pendingFocus = null
        if (pose) {
          studio.preset = null
          startOrbitTween(studio, pose)
        }
      }
      // Blend: 0 -> 1 on entry (~0.6 s), 1 -> 0 on exit (~0.9 s).
      // blend IS the interpolation factor film <-> orbit.
      const blendTarget = inStudio ? 1 : 0
      const blendLambda = inStudio ? 5 : 3.5
      studio.blend = THREE.MathUtils.damp(studio.blend, blendTarget, blendLambda, step)
      if (Math.abs(studio.blend - blendTarget) < 0.002) studio.blend = blendTarget

      if (studio.blend > 0) {
        const o = studio.orbit
        // Preset tween (power3.inOut, ~0.9 s); reduced motion snaps.
        if (studio.tween) {
          const tw = studio.tween
          if (reduced) {
            o.theta = tw.to.theta
            o.phi = tw.to.phi
            o.radius = tw.to.radius
            o.target = [...tw.to.target]
            studio.tween = null
          } else {
            const pk = easePower3InOut((performance.now() - tw.start) / tw.dur)
            o.theta = tw.from.theta + tw.dTheta * pk
            o.phi = lerp(tw.from.phi, tw.to.phi, pk)
            o.radius = lerp(tw.from.radius, tw.to.radius, pk)
            o.target = tw.from.target.map((v, i) => lerp(v, tw.to.target[i], pk))
            if (pk >= 1) studio.tween = null
          }
        } else if (inStudio && !studio.dragging) {
          // Inertia: damped velocity with friction after release.
          if (!reduced && (Math.abs(studio.vel.theta) > 0.001 || Math.abs(studio.vel.phi) > 0.001)) {
            o.theta += studio.vel.theta * step
            o.phi = Math.min(ORBIT_MAX_PHI, Math.max(ORBIT_MIN_PHI, o.phi + studio.vel.phi * step))
            const decay = Math.exp(-2.5 * step)
            studio.vel.theta *= decay
            studio.vel.phi *= decay
            if (Math.abs(studio.vel.theta) < 0.001) studio.vel.theta = 0
            if (Math.abs(studio.vel.phi) < 0.001) studio.vel.phi = 0
          } else if (!reduced && !studio.preset && performance.now() - studio.lastInteract > AUTO_ROTATE_IDLE_MS) {
            // D7: a tapped preset HOLDS until the user moves — auto-
            // rotate never resumes while a preset is active (drag /
            // wheel / pinch clear the preset in the input handlers).
            // With no preset active, resume only after ~15 s idle.
            o.theta += AUTO_ROTATE_SPEED * step
          }
        }
        // Flap opening for the interior preset, damped.
        studio.flapOpenCurrent = THREE.MathUtils.damp(
          studio.flapOpenCurrent,
          inStudio ? studio.flapOpen : 0,
          3,
          step
        )
        flapOpenRef.current = studio.flapOpenCurrent

        const orbitPos = orbitPosition(o, o.radius * fit)
        const b = easePower3InOut(studio.blend)
        camPos = filmPos.map((v, i) => lerp(v, orbitPos[i], b))
        camTgt = filmTgt.map((v, i) => lerp(v, o.target[i], b))
      } else {
        flapOpenRef.current = 0
      }
    }

    camera.position.set(camPos[0], camPos[1], camPos[2])
    camera.lookAt(camTgt[0], camTgt[1], camTgt[2])

    const dbg = debugRef.current
    dbg.t = t
    dbg.explode = explodeRef.current
    dbg.cam[0] = camera.position.x
    dbg.cam[1] = camera.position.y
    dbg.cam[2] = camera.position.z
    dbg.mode = studio?.mode ?? 'film'
    dbg.preset = studio?.preset ?? null
    dbg.lighting = studio?.lighting ?? 'warm'
    dbg.hardware = hardware
    dbg.finish = finish
    dbg.selected = selectedRef?.current || 'aurelle'
    if (studio) {
      dbg.orbit[0] = studio.orbit.theta
      dbg.orbit[1] = studio.orbit.phi
      dbg.orbit[2] = studio.orbit.radius
    }
    if (typeof window !== 'undefined') window.__zuniaDebug = dbg

    // ---- Lighting: film targets (S2 shift) vs studio targets
    // (preset × intensity slider). Both go through the same damped
    // live state, so entering/leaving the studio and moving the
    // slider never snap — intensities AND colours ease (rate ~4/s).
    // In film mode the slider is 1 by definition (film light is
    // the SHIP rig); the studio preset only applies while in studio.
    const lc = lightCur.current
    const m = inStudio ? Math.min(1.5, Math.max(0.5, studio?.lightIntensity ?? 1)) : 1
    let lt
    if (inStudio && studio) {
      const lp = LIGHTING_PRESETS[studio.lighting] || LIGHTING_PRESETS.warm
      lt = {
        key: lp.key * m, rim: lp.rim * m, warm: lp.warm * m, wash: lp.wash * m, fill: lp.fill * m, env: lp.env,
        keyColor: lp.keyColor, rimColor: lp.rimColor, warmColor: lp.warmColor, washColor: lp.washColor,
      }
    } else {
      lt = {
        key: lerp(2.4, 3.1, lightShift), rim: lerp(90, 150, lightShift),
        warm: lerp(140, 180, lightShift), wash: lerp(10, 14, lightShift), fill: 6,
        env: lerp(0.75, 0.95, lightShift),
        keyColor: 0xffe8c0, rimColor: 0xf5efe6, warmColor: 0xe3c98f, washColor: 0xffe0ae,
      }
    }
    const lightAlpha = 1 - Math.exp(-4 * step)
    lc.key += (lt.key - lc.key) * lightAlpha
    lc.rim += (lt.rim - lc.rim) * lightAlpha
    lc.warm += (lt.warm - lc.warm) * lightAlpha
    lc.wash += (lt.wash - lc.wash) * lightAlpha
    lc.fill += (lt.fill - lc.fill) * lightAlpha
    lc.env += (lt.env - lc.env) * lightAlpha
    lc.keyColor.lerp(_tmpColor.setHex(lt.keyColor), lightAlpha)
    lc.rimColor.lerp(_tmpColor.setHex(lt.rimColor), lightAlpha)
    lc.warmColor.lerp(_tmpColor.setHex(lt.warmColor), lightAlpha)
    lc.washColor.lerp(_tmpColor.setHex(lt.washColor), lightAlpha)
    if (keyRef.current) { keyRef.current.intensity = lc.key; keyRef.current.color.copy(lc.keyColor) }
    if (rimRef.current) { rimRef.current.intensity = lc.rim; rimRef.current.color.copy(lc.rimColor) }
    if (warmRef.current) { warmRef.current.intensity = lc.warm; warmRef.current.color.copy(lc.warmColor) }
    if (washRef.current) { washRef.current.intensity = lc.wash; washRef.current.color.copy(lc.washColor) }
    if (fillRef.current) fillRef.current.intensity = lc.fill
    scene.environmentIntensity = lc.env
    // ---- S4: backdrop warms as the arches close in (film only —
    // the studio keeps whatever backdrop the film had when parked).
    if (!inStudio && scene.background && scene.background.isColor) {
      scene.background.lerpColors(BG_COLD, BG_WARM, envClose)
    }

    // Gentle idle float + slow turn; frozen under reduced motion.
    // In studio the bag is held square to the camera (rotation
    // blends to neutral) so the presets frame it true; the float
    // stays — it is the same bag, not a frozen render.
    const studioBlend = studio ? easePower3InOut(studio.blend) : 0
    if (productRef.current) {
      const floatY = reduced ? 0 : Math.sin(time * 0.6) * 0.05
      const sway = reduced ? 0 : Math.sin(time * 0.12) * 0.04
      productRef.current.position.set(0, floatY, 0)
      productRef.current.rotation.set(
        lerp(k.rx + pd.y * 0.02, 0, studioBlend),
        lerp(k.ry + sway, 0, studioBlend),
        lerp(Math.sin(time * 0.2) * (reduced ? 0 : 0.015), 0, studioBlend)
      )
    }

    // ---- S6 collection: the hero bag slides left into the Aurelle
    // slot; Nocturne + Voyage grow in beside it. Selection brings
    // one bag forward (z +1.4, ×1.07) — damped, never snapped.
    const selected = selectedRef?.current || 'aurelle'
    const sel = selRef.current
    const sStep = step
    sel.aurelle = THREE.MathUtils.damp(sel.aurelle, selected === 'aurelle' ? 1 : 0, 4, sStep)
    sel.nocturne = THREE.MathUtils.damp(sel.nocturne, selected === 'nocturne' ? 1 : 0, 4, sStep)
    sel.voyage = THREE.MathUtils.damp(sel.voyage, selected === 'voyage' ? 1 : 0, 4, sStep)
    // C2 editorial follow: a non-trio bag selected in film mode is
    // followed, damped toward the collection appear — 0 before S6
    // (the hero S1–S5 is always the Aurelle tote, untouched) and 1
    // once the collection has formed at t=1, so the follow only
    // ever replaces the trio, never the hero opening.
    const followFit = EDITORIAL_FOLLOW_FIT[selected] || { scale: 1, fwd: trio.fwd, y: 0 }
    const followTarget = !inStudio && EDITORIAL_FOLLOW_IDS.has(selected) ? appear : 0
    const follow = THREE.MathUtils.damp(followRef.current, followTarget, 4, sStep)
    followRef.current = follow
    debugRef.current.follow = follow
    const float2 = reduced ? 0 : Math.sin(time * 0.6 + 2) * 0.04
    if (heroSlotRef.current) {
      // Studio: the hero bag re-centres (x 0, scale 1, z 0) so the
      // presets frame the one bag; the S6 trio parks out. Film:
      // the SHIP slot behaviour, untouched (blend = 0) — except
      // when a non-trio bag is followed: the slot re-centres and
      // grows to that bag's per-bag fit (scale / fwd / y), so the
      // followed bag reads large and whole in its editorial stage.
      // Trio selections keep the exact SHIP values (follow = 0).
      const filmSlotX = lerp(-trio.spread * appear, 0, follow)
      const filmSlotY = followFit.y * follow * appear
      const filmSlotZ = lerp(sel.aurelle * trio.fwd * appear, followFit.fwd * appear, follow)
      heroSlotRef.current.position.set(
        lerp(filmSlotX, 0, studioBlend),
        lerp(filmSlotY, 0, studioBlend),
        lerp(filmSlotZ, 0, studioBlend)
      )
      // Full size through S1–S5 (hero framing untouched); shrink to
      // the trio scale only as the collection forms.
      const filmSlotScale = lerp(
        lerp(1, trio.scale, appear) * (1 + sel.aurelle * 0.07 * appear),
        followFit.scale,
        follow
      )
      heroSlotRef.current.scale.setScalar(lerp(filmSlotScale, 1, studioBlend))
    }
    // D6: which silhouette the hero slot shows. Film: always the
    // Aurelle tote (the S6 trio logic above depends on it) — EXCEPT
    // when a non-trio bag is followed (C2): the tote crossfades out
    // as the followed variant crossfades in, both damped by the
    // follow amount, so the editorial stage shows THAT bag large
    // instead of the trio. Studio: the SELECTED bag of all six —
    // clutch is flat/wide with no strap/handle, hobo is taller with
    // a strap, tophandle is boxy with short handles, crossbody is
    // flat with a long strap, mini is a small scaled tote — damped,
    // so a bag switch grows the new silhouette in instead of
    // snapping. The unselected variants sit at 0.001, invisible.
    {
      const vis = heroVisRef.current
      const followVariant = HERO_VARIANT_BY_BAG[selected]
      const vt = inStudio
        ? {
            tote: selected === 'aurelle' ? 1 : 0,
            clutch: selected === 'nocturne' ? 1 : 0,
            hobo: selected === 'voyage' ? 1 : 0,
            tophandle: selected === 'ombeline' ? 1 : 0,
            crossbody: selected === 'thais' ? 1 : 0,
            mini: selected === 'lunelle' ? 1 : 0,
          }
        : {
            tote: 1 - follow,
            clutch: 0,
            hobo: 0,
            tophandle: followVariant === 'tophandle' ? follow : 0,
            crossbody: followVariant === 'crossbody' ? follow : 0,
            mini: followVariant === 'mini' ? follow : 0,
          }
      vis.tote = THREE.MathUtils.damp(vis.tote, vt.tote, 4, sStep)
      vis.clutch = THREE.MathUtils.damp(vis.clutch, vt.clutch, 4, sStep)
      vis.hobo = THREE.MathUtils.damp(vis.hobo, vt.hobo, 4, sStep)
      vis.tophandle = THREE.MathUtils.damp(vis.tophandle, vt.tophandle, 4, sStep)
      vis.crossbody = THREE.MathUtils.damp(vis.crossbody, vt.crossbody, 4, sStep)
      vis.mini = THREE.MathUtils.damp(vis.mini, vt.mini, 4, sStep)
      if (heroToteRef.current) heroToteRef.current.scale.setScalar(Math.max(0.001, vis.tote))
      if (heroClutchRef.current) heroClutchRef.current.scale.setScalar(Math.max(0.001, vis.clutch))
      if (heroHoboRef.current) heroHoboRef.current.scale.setScalar(Math.max(0.001, vis.hobo))
      if (heroTopHandleRef.current) heroTopHandleRef.current.scale.setScalar(Math.max(0.001, vis.tophandle))
      if (heroCrossbodyRef.current) heroCrossbodyRef.current.scale.setScalar(Math.max(0.001, vis.crossbody))
      if (heroMiniRef.current) heroMiniRef.current.scale.setScalar(Math.max(0.001, vis.mini))
    }
    // Variant y-scale moves the feet off the floor (clutch y 0.62
    // lifts its feet to -0.58; hobo y 1.08 sinks them to -1.02), so
    // each slot gets a floor offset that puts its feet back at -0.94:
    // clutch -0.36, hobo +0.08, tote 0.
    // C2: while a non-trio bag is followed, the S6 trio parks out
    // (scale -> 0.001 as follow -> 1) so the stage shows the one
    // followed bag, not the trio behind it. Trio selections keep
    // the exact SHIP values (follow = 0, trioPark = 1).
    const trioPark = 1 - follow
    if (nocturneRef.current) {
      const s = trio.scale * Math.max(0.001, appear) * (1 + sel.nocturne * 0.07) * trioPark
      nocturneRef.current.scale.setScalar(Math.max(0.001, lerp(s, 0.001, studioBlend)))
      nocturneRef.current.position.set(0, (-0.36 + float2) * appear, sel.nocturne * trio.fwd * appear)
      nocturneRef.current.rotation.y = -0.12 + (reduced ? 0 : Math.sin(time * 0.12 + 1) * 0.03)
    }
    if (voyageRef.current) {
      const s = trio.scale * Math.max(0.001, appear) * (1 + sel.voyage * 0.07) * trioPark
      voyageRef.current.scale.setScalar(Math.max(0.001, lerp(s, 0.001, studioBlend)))
      // Voyage follow fit (C2 observation — strap apex cropped at
      // the top of the stage framing): when selected, the forward
      // step eases 1.4 -> 1.25 and the bag sits 0.15 lower, so the
      // strap apex stays inside the frame. Unselected: the exact
      // SHIP values (sel.voyage = 0 zeroes both adjustments).
      voyageRef.current.position.set(trio.spread * appear, (0.08 - float2 - 0.15 * sel.voyage) * appear, sel.voyage * 1.25 * appear)
      voyageRef.current.rotation.y = -0.12 + (reduced ? 0 : Math.sin(time * 0.12 + 2) * 0.03)
    }
  })

  return (
    <group>
      {/* ---- Lighting: warm cinematic rig, ONE shadow light ---- */}
      <hemisphereLight args={[0xf5efe6, 0x1a120c, 0.5]} />
      {/* Key — warm, 45° left, the ONLY shadow caster (PCFSoft) */}
      <directionalLight
        ref={keyRef}
        position={[4.5, 7, 5.5]}
        intensity={2.4}
        color={0xffe8c0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      {/* Warm spot from top-left — gold edge glow, no shadow */}
      <spotLight
        ref={warmRef}
        position={[-5, 6, 4]}
        angle={0.5}
        penumbra={1}
        intensity={140}
        distance={32}
        color={0xe3c98f}
      />
      {/* Cool rim from behind right — separates bag from the dark */}
      <spotLight
        ref={rimRef}
        position={[3, 4, -6]}
        angle={0.55}
        penumbra={1}
        intensity={90}
        distance={30}
        color={0xf5efe6}
      />
      {/* Soft fill, low */}
      <pointLight ref={fillRef} position={[-3, 0.5, 5]} intensity={6} distance={14} color={0xc4a795} />
      {/* Warm front wash — small gold hardware (clasp, medallion, rings)
          faces the camera and would otherwise reflect only the dark
          room and read as black; this gives it warm light to reflect. */}
      <pointLight ref={washRef} position={[0, 1.2, 6]} intensity={10} distance={16} color={0xffe0ae} />

      <Environment filmRef={filmRef} />

      {/* Hero bag = Aurelle Tote in film. In the studio the same slot
          carries the SELECTED bag's silhouette (D6): the tote (GLB),
          the Nocturne clutch (flat/wide, no strap/handle), the
          Voyage hobo (taller, strap), the Ombeline top-handle (boxy,
          short handles), the Thaïs crossbody (flat, long strap) and
          the Lunelle mini (small scaled tote) all live here, each
          wearing the same live colourway / hardware / finish / flap
          state, and the rig scales the selected one in per frame.
          Floor offsets are VARIANT_FLOOR_OFFSET (Handbag.jsx) so
          every variant's feet sit at -0.94. */}
      <group ref={heroSlotRef}>
        <group ref={productRef}>
          <group ref={heroToteRef}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="tote" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
          <group ref={heroClutchRef} scale={0.001} position={[0, -0.36, 0]}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="clutch" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
          <group ref={heroHoboRef} scale={0.001} position={[0, 0.08, 0]}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="hobo" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
          <group ref={heroTopHandleRef} scale={0.001} position={[0, VARIANT_FLOOR_OFFSET.tophandle, 0]}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="tophandle" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
          <group ref={heroCrossbodyRef} scale={0.001} position={[0, VARIANT_FLOOR_OFFSET.crossbody, 0]}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="crossbody" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
          <group ref={heroMiniRef} scale={0.001} position={[0, VARIANT_FLOOR_OFFSET.mini, 0]}>
            <Handbag colourway={colourway} explodeRef={explodeRef} variant="mini" hardware={hardware} finish={finish} flapOpenRef={flapOpenRef} />
          </group>
        </group>
      </group>
      {/* Collection siblings — same rig, silhouette variants.
          Scale 0.001 until S6 so they are invisible before their
          entrance (appear = 0); no explode on these two. */}
      <group ref={nocturneRef} scale={0.001}>
        <Handbag colourway="noir" variant="clutch" />
      </group>
      <group ref={voyageRef} scale={0.001}>
        <Handbag colourway="espresso" variant="hobo" />
      </group>
    </group>
  )
}

export { KEYS }
