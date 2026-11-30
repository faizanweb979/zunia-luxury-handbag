import * as THREE from 'three'

/**
 * Procedural canvas textures — no external image assets.
 *
 * The leather grain is MANDATORY: flat leather is the #1 cheap tell.
 * Grain is drawn as fine cellular noise (many tiny irregular cells +
 * speckle) into a greyscale canvas, used as bumpMap AND roughnessMap
 * so the surface breaks up highlights instead of shading flat.
 * A matching normal-ish variation is faked by the bump; a true
 * normal map from noise adds little at this scale and costs a second
 * texture — bump + roughness is the honest, cheap route.
 */

function makeCanvas(size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return c
}

/** Fine leather grain — 512px greyscale noise, tileable-ish. */
export function makeLeatherGrainTexture(size = 512) {
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)

  // Large soft blotches — uneven dye / pore density variation.
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 14 + Math.random() * 42
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    const light = Math.random() > 0.5
    g.addColorStop(0, light ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)')
    g.addColorStop(1, 'rgba(128,128,128,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Cellular grain: thousands of tiny irregular pores.
  // QA blocker #3: pores were too small / low-contrast to read even
  // at 2x macro — larger pores (up to ~3px), wider value spread
  // (70..190 grey) and higher alpha so the bump + roughness maps
  // actually break up the surface.
  for (let i = 0; i < 30000; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 0.8 + Math.random() * 2.2
    const v = 70 + Math.floor(Math.random() * 120) // 70..190 grey
    ctx.fillStyle = `rgba(${v},${v},${v},${0.35 + Math.random() * 0.55})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Mid-size cells — the pore clusters the eye actually reads at
  // macro distance; without these the fine speckle averages out
  // to a smooth surface under soft light.
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 1.5 + Math.random() * 2.5
    const v = 80 + Math.floor(Math.random() * 100) // 80..180 grey
    ctx.fillStyle = `rgba(${v},${v},${v},${0.2 + Math.random() * 0.3})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Fine creases — short random strokes, very low alpha.
  ctx.lineWidth = 0.7
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const a = Math.random() * Math.PI
    const len = 3 + Math.random() * 9
    ctx.strokeStyle = `rgba(60,60,60,${0.08 + Math.random() * 0.12})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  tex.anisotropy = 4
  return tex
}

/**
 * Stitch texture — a dashed line on a transparent strip.
 * `color` is the thread colour (deep bronze #6E4F2A by default).
 * Applied to thin planes laid along flap / pocket / body edges.
 * Tile the strip by setting repeat.x to the edge length in dashes.
 */
export function makeStitchTexture(color = '#8a6d3b', size = 256) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = 32
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, size, 32)
  ctx.fillStyle = color
  // QA blocker #10: 14x8 dashes read as dotted perforation at macro.
  // Short dashes — longer (18px) and narrower (5px) with an 8px gap —
  // plus a warmer Deep Bronze thread (#8a6d3b) read as thread, not dots.
  const dash = 18
  const gap = 8
  for (let x = 2; x < size; x += dash + gap) {
    // Slightly rounded dash — reads as thread, not a barcode.
    ctx.beginPath()
    ctx.roundRect(x, 13.5, dash, 5, 2.5)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 4
  return tex
}

/**
 * Radial glow sprite — soft gold halo behind the bag / at shaft bases.
 * Used on additive planes; never as a bloom substitute on the bag itself.
 */
export function makeGlowTexture(size = 256) {
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(227,201,143,0.85)')
  g.addColorStop(0.35, 'rgba(198,161,91,0.32)')
  g.addColorStop(1, 'rgba(198,161,91,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(c)
}

/** Vertical backdrop gradient — espresso warmth up top, soft black below. */
export function makeBackdropTexture(w = 64, h = 512) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#241811')
  g.addColorStop(0.45, '#17100b')
  g.addColorStop(1, '#0a0806')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
