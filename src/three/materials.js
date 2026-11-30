import * as THREE from 'three'
import { makeLeatherGrainTexture } from './textures.js'

/**
 * ZUNIA materials — one shared set, colourways swap colours only.
 * Palette (CREATIVE-DIRECTION.md, locked):
 *   Champagne Gold #C6A15B · Light Gold #E3C98F · Warm Ivory #F5EFE6
 *   Espresso #2E1F16 · Soft Black #0E0C0A · Deep Bronze #6E4F2A
 *
 * Leather: MeshPhysicalMaterial, roughness 0.55–0.70, clearcoat
 * 0.15–0.30, sheen for the soft leather bloom, procedural grain
 * bump + roughness maps (flat leather is the #1 cheap tell).
 * Gold: metalness 1.0, roughness 0.12–0.25, envMapIntensity 1.2–1.6.
 * Gold only reads as gold with something to reflect — the scene
 * provides a RoomEnvironment PMREM env + warm panels (see SceneRig).
 */

export const COLOURWAYS = {
  champagne: {
    label: 'Champagne',
    leather: 0xcbb27a,
    leatherDark: 0xa8874f,
    lining: 0x2e1f16,
    stitch: '#8a6d3b',
    hardware: 0xc6a15b,
  },
  espresso: {
    label: 'Espresso',
    leather: 0x2e1f16,
    leatherDark: 0x20140d,
    lining: 0x1a0f09,
    stitch: '#c4a795',
    hardware: 0xc6a15b,
  },
  noir: {
    label: 'Noir',
    leather: 0x171310,
    leatherDark: 0x0e0c0a,
    lining: 0x241811,
    stitch: '#c6a15b',
    hardware: 0xe3c98f,
  },
}

export const COLOURWAY_NAMES = Object.keys(COLOURWAYS)

/**
 * Hardware finishes — gold is the house default; silver is the same
 * hardware re-plated: colour #D8D8DC-ish with the environment doing
 * the work (metalness 1.0, envMapIntensity kept hot so the silver
 * reads as polished metal, not grey plastic). Each role keeps its
 * relative brightness/roughness: bright = mirror faces, dark =
 * recessed rings/bars, medallion = soft wash, clasp = hot env.
 */
export const HARDWARE = {
  gold: {
    label: 'Gold',
    base: 0xc6a15b,
    bright: 0xe3c98f,
    dark: 0x8a6d3b,
    baseRoughness: 0.18,
    brightRoughness: 0.12,
    darkRoughness: 0.25,
    medallionRoughness: 0.3,
    claspRoughness: 0.16,
    envBase: 1.45,
    envBright: 1.6,
    envDark: 1.2,
    envMedallion: 0.85,
    envClasp: 1.8,
  },
  silver: {
    label: 'Silver',
    base: 0xd8d8dc,
    bright: 0xe9e9ed,
    dark: 0x8f8f96,
    baseRoughness: 0.18,
    brightRoughness: 0.12,
    darkRoughness: 0.25,
    medallionRoughness: 0.3,
    claspRoughness: 0.16,
    envBase: 1.45,
    envBright: 1.6,
    envDark: 1.2,
    envMedallion: 0.85,
    envClasp: 1.8,
  },
}

export const HARDWARE_NAMES = Object.keys(HARDWARE)

/** The DOM studio panel (src/data/collection.js) passes these ids:
 * lighting 'studio-warm', finishes 'premium-leather' /
 * 'smooth-matte'. Normalise every setter input so the API accepts
 * both the DOM ids and the short canonical keys — and is
 * case/space/hyphen forgiving. Canonical keys are what get* returns. */
export function normalizeHardwareName(name) {
  if (typeof name !== 'string') return ''
  return name.toLowerCase().trim()
}

export function normalizeFinishName(name) {
  if (typeof name !== 'string') return ''
  let n = name.toLowerCase().trim().replace(/[_\s]+/g, '-')
  n = n.replace(/^smooth-/, '').replace(/-leather$/, '')
  return n
}

export function normalizeLightingName(name) {
  if (typeof name !== 'string') return ''
  let n = name.toLowerCase().trim().replace(/[_\s]+/g, '-')
  n = n.replace(/^studio-/, '')
  return n
}

/**
 * Material finishes — PBR values that ACTUALLY change on the leather
 * (and leatherDark) materials. Grain (bumpMap) is never removed:
 * premium/matte keep full grain, glossy softens it honestly
 * (bumpScale 2.6 -> 1.2) because a gloss coat levels the surface.
 */
export const FINISHES = {
  premium: {
    label: 'Premium leather',
    leather: { roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.65, sheen: 0.35, sheenRoughness: 0.6, bumpScale: 2.6 },
    leatherDark: { roughness: 0.68, clearcoat: 0.15, clearcoatRoughness: 0.6, sheen: 0.25, sheenRoughness: 0.7, bumpScale: 1.8 },
  },
  suede: {
    label: 'Suede',
    leather: { roughness: 0.95, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0.9, sheenRoughness: 0.45, bumpScale: 2.6 },
    leatherDark: { roughness: 0.95, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0.9, sheenRoughness: 0.5, bumpScale: 1.8 },
  },
  matte: {
    label: 'Smooth matte leather',
    leather: { roughness: 0.8, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0.1, sheenRoughness: 0.7, bumpScale: 2.6 },
    leatherDark: { roughness: 0.85, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0.1, sheenRoughness: 0.7, bumpScale: 1.8 },
  },
  glossy: {
    label: 'Glossy leather',
    leather: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.1, sheenRoughness: 0.7, bumpScale: 1.2 },
    leatherDark: { roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.1, sheenRoughness: 0.7, bumpScale: 1.0 },
  },
}

export const FINISH_NAMES = Object.keys(FINISHES)

function applyFinishToMaterial(mat, values) {
  mat.roughness = values.roughness
  mat.clearcoat = values.clearcoat
  mat.clearcoatRoughness = values.clearcoatRoughness
  mat.sheen = values.sheen
  mat.sheenRoughness = values.sheenRoughness
  mat.bumpScale = values.bumpScale
  // Sheen on/off can change the compiled program — force a recompile
  // so a finish swap never renders with the previous program.
  mat.needsUpdate = true
}

/** Apply a hardware finish to a material set, in place (no rebuild). */
export function applyHardware(mats, name, hardwareColor) {
  const key = normalizeHardwareName(name)
  const hw = HARDWARE[key]
  if (!hw) throw new Error(`Unknown hardware "${name}". Known: ${HARDWARE_NAMES.join(', ')}`)
  // D3: the hardware choice wins over the colourway. Every colourway
  // defines `hardware` as a gold hex, so `hardwareColor ?? hw.base`
  // always resolved to gold and the silver base (0xd8d8dc) never
  // landed — silver was a visual no-op. Gold keeps its per-colourway
  // tint (noir gold is lighter than champagne gold); silver always
  // uses the silver table's base/bright/dark.
  const base = key === 'gold' ? (hardwareColor ?? hw.base) : hw.base
  mats.gold.color.setHex(base)
  mats.gold.roughness = hw.baseRoughness
  mats.gold.envMapIntensity = hw.envBase
  mats.goldBright.color.setHex(hw.bright)
  mats.goldBright.roughness = hw.brightRoughness
  mats.goldBright.envMapIntensity = hw.envBright
  mats.goldDark.color.setHex(hw.dark)
  mats.goldDark.roughness = hw.darkRoughness
  mats.goldDark.envMapIntensity = hw.envDark
  mats.goldMedallion.color.setHex(base)
  mats.goldMedallion.roughness = hw.medallionRoughness
  mats.goldMedallion.envMapIntensity = hw.envMedallion
  mats.goldClasp.color.setHex(base)
  mats.goldClasp.roughness = hw.claspRoughness
  mats.goldClasp.envMapIntensity = hw.envClasp
  return key
}

/** Apply a leather finish to a material set, in place (no rebuild). */
export function applyFinish(mats, name) {
  const key = normalizeFinishName(name)
  const f = FINISHES[key]
  if (!f) throw new Error(`Unknown finish "${name}". Known: ${FINISH_NAMES.join(', ')}`)
  applyFinishToMaterial(mats.leather, f.leather)
  applyFinishToMaterial(mats.leatherDark, f.leatherDark)
  return key
}

/**
 * Build a fresh material set for one colourway. The hero keeps the
 * shared singleton via getMaterials(); the collection trio builds one
 * set per bag so Aurelle / Nocturne / Voyage can wear different
 * colourways at the same time without recolouring each other.
 * Grain texture is generated per set (cheap 512px canvas).
 */
export function createMaterialSet(name = 'champagne') {
  const cw = COLOURWAYS[name] || COLOURWAYS.champagne
  const grain = makeLeatherGrainTexture(512)

  const leather = new THREE.MeshPhysicalMaterial({
    color: cw.leather,
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.65,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xe3c98f),
    sheenRoughness: 0.6,
    bumpMap: grain,
    // QA blocker #3: 0.6 was far too subtle at this scale (three r186
    // bumpScale is world-ish) — the macro read as smooth plastic.
    // 2.6 makes the grain break up highlights at macro without
    // turning to sandpaper at hero distance; clearcoat lowered so
    // the gloss layer does not iron the bump flat again.
    bumpScale: 2.6,
    roughnessMap: grain,
    envMapIntensity: 0.9,
  })

  const leatherDark = new THREE.MeshPhysicalMaterial({
    color: cw.leatherDark,
    roughness: 0.68,
    metalness: 0.0,
    clearcoat: 0.15,
    clearcoatRoughness: 0.6,
    sheen: 0.25,
    sheenRoughness: 0.7,
    bumpMap: grain,
    bumpScale: 1.8,
    roughnessMap: grain,
    envMapIntensity: 0.8,
  })

  const lining = new THREE.MeshStandardMaterial({
    color: cw.lining,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.4,
  })

  const gold = new THREE.MeshPhysicalMaterial({
    color: cw.hardware,
    metalness: 1.0,
    roughness: 0.18,
    envMapIntensity: 1.45,
    clearcoat: 0.1,
  })

  const goldBright = new THREE.MeshPhysicalMaterial({
    color: 0xe3c98f,
    metalness: 1.0,
    roughness: 0.12,
    envMapIntensity: 1.6,
  })

  const goldDark = new THREE.MeshPhysicalMaterial({
    color: 0x8a6d3b,
    metalness: 1.0,
    roughness: 0.25,
    envMapIntensity: 1.2,
  })

  // QA blocker #1 — medallion: a flat mirror face reflects the dark
  // room (bronze disc at p0) or blows out under the key (white circle
  // at t=1.0). Dedicated face material: higher roughness (0.30) and
  // lower envMapIntensity (0.85) blur the env reflection into a soft
  // champagne wash, so the dome holds #C6A15B tone at all angles
  // instead of mirroring the room or the key light.
  const goldMedallion = new THREE.MeshPhysicalMaterial({
    color: cw.hardware,
    metalness: 1.0,
    roughness: 0.3,
    envMapIntensity: 0.85,
    clearcoat: 0.05,
  })

  // QA blocker #2 — clasp: flat faces away from the key/env read as
  // brown cardboard. Dedicated clasp material with a hotter env
  // response (1.8) and slightly lower roughness (0.16) so its faces
  // pick up the warm RoomEnvironment + front wash and read gold.
  const goldClasp = new THREE.MeshPhysicalMaterial({
    color: cw.hardware,
    metalness: 1.0,
    roughness: 0.16,
    envMapIntensity: 1.8,
    clearcoat: 0.1,
  })

  return { leather, leatherDark, lining, gold, goldBright, goldDark, goldMedallion, goldClasp, grain }
}

/**
 * Shared singleton for the hero bag (one bag, one set). The trio
 * uses createMaterialSet() directly so each bag keeps its own colours.
 */
let cached = null

export function getMaterials() {
  if (cached) return cached
  cached = createMaterialSet('champagne')
  return cached
}

/** Apply a colourway — colour swap only, no new geometry. */
export function applyColourway(name) {
  const cw = COLOURWAYS[name]
  if (!cw) throw new Error(`Unknown colourway "${name}". Known: ${COLOURWAY_NAMES.join(', ')}`)
  const m = getMaterials()
  m.leather.color.setHex(cw.leather)
  m.leatherDark.color.setHex(cw.leatherDark)
  m.lining.color.setHex(cw.lining)
  m.gold.color.setHex(cw.hardware)
  m.goldMedallion.color.setHex(cw.hardware)
  m.goldClasp.color.setHex(cw.hardware)
  return name
}
