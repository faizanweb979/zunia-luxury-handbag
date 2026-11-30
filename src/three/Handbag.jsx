import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { COLOURWAYS, createMaterialSet, applyHardware, applyFinish } from './materials.js'
import { makeStitchTexture } from './textures.js'

useGLTF.preload('/models/aurelle-tote.glb')

/**
 * Handbag — procedural geometry ONLY, never a static image.
 * The Aurelle Tote: structured tote, tapered body (wider at the base),
 * overlapping flap with a real seam gap, top handle + shoulder strap,
 * champagne-gold clasp / rings / feet.
 *
 * Explode (craft view): `explodeRef.current` 0..1 — flap hinges
 * open around its top edge (small lift only), handle rises slightly,
 * clasp comes forward a little, lining is revealed. Damped
 * inside useFrame; no React state per frame. Travel is deliberately
 * small (QA blocker #5): the parts must still read as ONE bag.
 *
 * Colourways: `colourway` prop ('champagne' | 'espresso' | 'noir')
 * swaps material colours only (see materials.js).
 *
 * Variants (scroll-film Scene 6 collection + studio): `variant` prop
 * ('tote' | 'clutch' | 'hobo' | 'tophandle' | 'crossbody' | 'mini')
 * reuses this SAME rig with a silhouette scale — no second model.
 * 'clutch' is flatter/wider with no strap or top handle (slim
 * evening piece); 'hobo' is taller/narrower with the strap kept
 * (soft shoulder silhouette); 'tophandle' is boxy with short
 * handles and no strap; 'crossbody' is flat with a long strap and
 * no top handle; 'mini' is a small scaled tote with top handle.
 * The hero bag is variant 'tote' in champagne; the trio wears one
 * colourway each.
 * Each instance builds its OWN material set (createMaterialSet) so
 * three bags can wear three colourways at once.
 */

export const VARIANT_SCALE = {
  tote: [1, 1, 1],
  clutch: [1.18, 0.62, 0.72],
  hobo: [0.88, 1.08, 0.95],
  // 3 new collection variants (same rig, silhouette scale only):
  // tophandle = boxy structured top-handle (wider than tall, short
  // handles, no shoulder strap); crossbody = flat shoulder bag
  // (slim depth, long strap, no top handle); mini = small scaled
  // tote with top handle (uniform 0.62, no shoulder strap).
  tophandle: [1.08, 0.78, 0.92],
  crossbody: [1.02, 0.82, 0.55],
  mini: [0.62, 0.62, 0.62],
}

/**
 * Floor offset per variant: the y-scale moves the feet off the
 * floor (feet sit at local y −0.94), so each variant gets the
 * offset that puts its feet back at −0.94: −0.94 × (1 − sy).
 * SceneRig.jsx applies these to the hero-slot groups.
 */
export const VARIANT_FLOOR_OFFSET = {
  tote: 0,
  clutch: -0.36,
  hobo: 0.08,
  tophandle: -0.21,
  crossbody: -0.17,
  mini: -0.36,
}

function taperedBodyGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-1.18, -0.85)
  s.lineTo(1.18, -0.85)
  s.quadraticCurveTo(1.24, -0.4, 1.08, 0.2)
  s.quadraticCurveTo(1.04, 0.62, 1.0, 0.85)
  s.lineTo(-1.0, 0.85)
  s.quadraticCurveTo(-1.04, 0.62, -1.08, 0.2)
  s.quadraticCurveTo(-1.24, -0.4, -1.18, -0.85)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 16,
  })
  g.translate(0, 0, -0.39)
  g.computeVertexNormals()
  return g
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function flapGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-1.02, 0.42)
  s.lineTo(1.02, 0.42)
  s.quadraticCurveTo(1.06, 0.1, 0.98, -0.18)
  s.quadraticCurveTo(0.9, -0.42, 0.55, -0.44)
  s.lineTo(-0.55, -0.44)
  s.quadraticCurveTo(-0.9, -0.42, -0.98, -0.18)
  s.quadraticCurveTo(-1.06, 0.1, -1.02, 0.42)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 16,
  })
  g.translate(0, 0, -0.065)
  g.computeVertexNormals()
  return g
}

function pocketGeometry() {
  const g = new THREE.ExtrudeGeometry(roundedRectShape(1.72, 0.88, 0.12), {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 12,
  })
  g.translate(0, 0, -0.045)
  return g
}

export default function Handbag({
  colourway = 'champagne',
  explodeRef,
  variant = 'tote',
  hardware = 'gold',
  finish = 'premium',
  // Studio interior preset: extra flap opening 0..1, driven by the
  // rig (damped). 0 = film behaviour only; 1 = flap hinged ~75° open
  // so the camera can look into the lining cavity.
  flapOpenRef,
}) {
  // Per-instance material set: the trio needs three colourways at once.
  // (The hero singleton getMaterials()/applyColourway() stay exported
  // for compat; this component no longer mutates the shared set.)
  const mats = useMemo(() => createMaterialSet(colourway), [colourway])
  const cw = COLOURWAYS[colourway] || COLOURWAYS.champagne
  // LIVE studio swaps: hardware + finish mutate this instance's
  // materials in place — same model, same geometry, no rebuild.
  useEffect(() => {
    applyHardware(mats, hardware, cw.hardware)
    applyFinish(mats, finish)
  }, [mats, hardware, finish, cw.hardware])
  const vScale = VARIANT_SCALE[variant] || VARIANT_SCALE.tote
  const isClutch = variant === 'clutch'
  const isTopHandle = variant === 'tophandle'
  const isCrossbody = variant === 'crossbody'
  const isMini = variant === 'mini'
  // Handle / strap per silhouette (all three new variants reuse the
  // same handle + strap geometry, only visibility and scale change):
  // tophandle = short handles (flattened arc), no strap; crossbody =
  // no top handle, long strap (strap group stretched in y);
  // mini = top handle kept (shrunk by the 0.62 uniform scale), no
  // strap; clutch = neither (existing behaviour).
  const showHandle = !isClutch && !isCrossbody
  const showStrap = !isClutch && !isTopHandle && !isMini
  const handleScale = isTopHandle ? [0.75, 0.6, 1] : [1, 1, 1]
  const strapScale = isCrossbody ? [1, 1.25, 1] : [1, 1, 1]

  // ---- GLB Aurelle (tote ONLY) -------------------------------------
  // The Blender-built Aurelle (public/models/aurelle-tote.glb, plain,
  // 1.18 MB — NOT the Draco file) replaces the procedural geometry
  // for variant 'tote'. Nocturne/Voyage keep the procedural rig below.
  // useGLTF suspends on first load: HandbagCanvas wraps the scene in
  // <Suspense>. The hook runs unconditionally (hooks order); the clone
  // below is only built for the tote.
  const isTote = variant === 'tote'
  const { scene: gltfScene } = useGLTF('/models/aurelle-tote.glb')
  // Per-instance clone: useGLTF caches by URL, so every instance
  // shares one scene object — and Object3D.clone() SHARES materials.
  // Clone materials too, ONE instance per material NAME per bag, so
  // the trio can wear three colourways without recolouring itself.
  const glb = useMemo(() => {
    if (!isTote || !gltfScene) return null
    const c = gltfScene.clone(true)
    const byName = new Map()
    c.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return
      const name = o.material?.name
      if (name && !byName.has(name)) byName.set(name, o.material.clone())
      if (name) o.material = byName.get(name)
      o.castShadow = true
      o.receiveShadow = true
    })
    return { clone: c, byName }
  }, [gltfScene, isTote])
  // Material roles by NAME (never index) — the same COLOURWAYS /
  // HARDWARE / FINISHES tables as the procedural set.
  const glbMats = useMemo(() => {
    if (!glb) return null
    const m = (n) => glb.byName.get(n)
    // GoldBright does NOT exist in the GLB (verified by parse: 9
    // materials; the exporter dropped the unassigned material).
    // applyHardware still writes mats.goldBright, so give it an
    // ORPHAN clone of the plain gold — the bright values land in a
    // material no mesh uses, and the real gold keeps its own base
    // values. (No mesh in this file uses goldBright.)
    return {
      leather: m('Leather_Champagne'),
      leatherDark: m('LeatherDark_Champagne'),
      lining: m('Lining_Espresso'),
      gold: m('Gold_Champagne'),
      goldBright: m('Gold_Champagne') ? m('Gold_Champagne').clone() : null,
      goldDark: m('GoldDark'),
      goldMedallion: m('GoldMedallion'),
      goldClasp: m('GoldClasp'),
      goldClaspPlate: m('GoldClaspPlate'),
      stitch: m('Stitch_Bronze'),
    }
  }, [glb])
  // GLB recolour — runs on colourway / hardware / finish change, on
  // this instance's clone only.
  useEffect(() => {
    if (!glbMats) return
    glbMats.leather?.color.setHex(cw.leather)
    glbMats.leatherDark?.color.setHex(cw.leatherDark)
    glbMats.lining?.color.setHex(cw.lining)
    if (glbMats.stitch) glbMats.stitch.color.set(cw.stitch)
    applyHardware(glbMats, hardware, cw.hardware)
    // GoldClaspPlate has no procedural counterpart: same hardware
    // base colour, but KEEP its built-in roughness 0.28 (v3 fix) —
    // applyHardware never touches it. Do NOT darken it to chase the
    // Blender test studio; the site env is the reference.
    if (glbMats.goldClaspPlate && glbMats.gold) glbMats.goldClaspPlate.color.copy(glbMats.gold.color)
    applyFinish(glbMats, finish)
    // D5: the GLB grain normal map ships weak (Blender strength
    // ~0.45) and reads as faint mottling, not clear pores, on light
    // champagne at 2× macro — while the same map reads strongly on
    // espresso/noir. Raise normalScale so the pores break up
    // highlights at macro. Glossy keeps a softer boost (a gloss
    // coat levels the surface honestly). This touches ONLY the
    // normal map — no colour change, no darkening of the gold.
    const grainBoost = finish === 'glossy' ? 1.2 : 2.0
    for (const k of ['leather', 'leatherDark']) {
      const m = glbMats[k]
      if (m && m.normalScale) m.normalScale.set(grainBoost, grainBoost)
    }
  }, [glbMats, hardware, finish, cw])
  // Animated nodes + their base LOCAL positions (captured from the
  // loaded nodes, never hardcoded). No Feet parent group exists —
  // the four Foot_* nodes are static and need no ref.
  const glbNodes = useMemo(() => {
    if (!glb) return null
    const get = (n) => glb.clone.getObjectByName(n)
    const flap = get('FlapPivot')
    const handle = get('Handle')
    const clasp = get('Clasp')
    const strap = get('Strap')
    const lining = get('Lining')
    if (!flap || !handle || !clasp || !strap || !lining) return null
    return {
      flap,
      handle,
      clasp,
      strap,
      lining,
      base: {
        flap: flap.position.clone(),
        handle: handle.position.clone(),
        clasp: clasp.position.clone(),
        strap: strap.position.clone(),
        lining: lining.position.clone(),
      },
    }
  }, [glb])

  const bodyGeo = useMemo(() => taperedBodyGeometry(), [])
  const flapGeo = useMemo(() => flapGeometry(), [])
  const pocketGeo = useMemo(() => pocketGeometry(), [])
  // Pocket welt/piping — a slightly larger rounded-rect plate behind
  // the pocket (QA blocker #6): its darker rim shows around the
  // pocket edge so the pocket reads as sewn-on, not pasted on.
  const pocketWeltGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRectShape(1.8, 0.96, 0.15), {
      depth: 0.02,
      bevelEnabled: false,
      curveSegments: 12,
    })
    g.translate(0, 0, -0.01)
    return g
  }, [])
  const strapCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.08, 0.72, -0.05),
        new THREE.Vector3(-0.95, 1.85, -0.28),
        new THREE.Vector3(0, 2.28, -0.34),
        new THREE.Vector3(0.95, 1.85, -0.28),
        new THREE.Vector3(1.08, 0.72, -0.05),
      ]),
    []
  )
  const strapGeo = useMemo(() => new THREE.TubeGeometry(strapCurve, 48, 0.055, 10, false), [strapCurve])
  const stitchTex = useMemo(() => makeStitchTexture(cw.stitch), [cw.stitch])
  const stitchTexFlap = useMemo(() => {
    const t = makeStitchTexture(cw.stitch)
    t.repeat.set(5, 1)
    return t
  }, [cw.stitch])
  const stitchTexPocket = useMemo(() => {
    const t = makeStitchTexture(cw.stitch)
    t.repeat.set(4, 1)
    return t
  }, [cw.stitch])

  // Explode rig — damped toward explodeRef.current each frame.
  const flapRef = useRef()
  const handleRef = useRef()
  const claspRef = useRef()
  const strapGroupRef = useRef()
  const liningRef = useRef()
  const eRef = useRef(0)

  useFrame((_, dt) => {
    const target = explodeRef ? explodeRef.current : 0
    const e = THREE.MathUtils.damp(eRef.current, target, 4, Math.min(dt, 0.1))
    eRef.current = e
    // Studio interior opening: extra hinge on top of the film explode.
    const flapExtra = flapOpenRef ? flapOpenRef.current ?? 0 : 0
    if (glbNodes) {
      // ---- GLB tote branch: LOCAL frame ----
      // Root AurelleTote carries +90° X, so a world delta (dx,dy,dz)
      // is local (dx,dz,−dy) — the position code below is exactly
      // SWAP-SPEC §5c, with bases captured from the loaded nodes.
      // ROTATIONS (probe-verified in three r186 — the spec's §5c
      // rotation offset is WRONG, see below): the GLB child geometry
      // faces local +Y, so its world rest Euler is +π/2, not 0. The
      // procedural WORLD tilt −0.06 therefore maps to LOCAL −0.06 —
      // setting −π/2−0.06 would lay the flap flat, facing up. Same
      // for the clasp: as-loaded local −0.18 already IS the world
      // −0.18 tilt (plate world Euler π/2−0.18, front-facing) — its
      // rotation is never overwritten here. Proof is the derivation
      // probe (window.__zuniaGlb): at e=1 the world positions must
      // read flap (0,1.22,0.67), clasp (0,0.34,0.87), handle y 1.21,
      // strap (0,0.35,−0.20), lining y 0.94.
      const b = glbNodes.base
      glbNodes.flap.position.set(
        b.flap.x,
        b.flap.y + 0.15 * e + 0.1 * flapExtra,
        b.flap.z - 0.18 * e - 0.22 * flapExtra,
      )
      glbNodes.flap.rotation.x = -0.06 - 0.35 * e - 0.95 * flapExtra
      glbNodes.handle.position.set(b.handle.x, b.handle.y, b.handle.z - 0.35 * e)
      glbNodes.clasp.position.set(b.clasp.x, b.clasp.y + 0.25 * e, b.clasp.z - 0.1 * e)
      glbNodes.strap.position.set(b.strap.x, b.strap.y - 0.2 * e, b.strap.z - 0.35 * e)
      // D4: the GLB lining's rim sits at world y 0.82, BELOW the
      // body's solid top wall (~0.92, measured in the GLB file) — so
      // from above, the body top seals the cavity shut and no camera
      // angle can ever show it; the flap was never the only blocker.
      // The interior preset therefore lifts the lining with the flap
      // opening — the same mechanism as the explode lift (0.12 at
      // e=1) — so the open-top rim clears the body rim and the dark
      // cavity reads from the overhead interior camera. At f=0.6 the
      // lift is 0.15 and the rim sits at ~0.97, just proud of the
      // body top; the flap closes it again on exit (flapExtra -> 0).
      glbNodes.lining.position.set(b.lining.x, b.lining.y, b.lining.z - 0.12 * e - 0.25 * flapExtra)
      glbNodes.lining.visible = true
      if (typeof window !== 'undefined') {
        // Bag-frame positions: local (x,y,z) through the root Rx(+90°)
        // is (x,−z,y). These are the SWAP-SPEC §5c derivation values
        // (bag frame — BEFORE the product group's KEYS rotation, so
        // they are independent of camera t). At e=1: flap (0,1.22,0.67),
        // clasp (0,0.34,0.87), handle y 1.21, strap (0,0.35,−0.20),
        // lining node-origin y 0.12 (its geometry top moves 0.82→0.94).
        const bp = (o) => {
          const p = o.position
          return [+p.x.toFixed(3), +(-p.z).toFixed(3), +p.y.toFixed(3)]
        }
        window.__zuniaGlb = {
          e: +e.toFixed(3),
          flapExtra: +flapExtra.toFixed(3),
          flap: bp(glbNodes.flap),
          clasp: bp(glbNodes.clasp),
          handle: bp(glbNodes.handle),
          strap: bp(glbNodes.strap),
          lining: bp(glbNodes.lining),
        }
      }
      return
    }
    if (flapRef.current) {
      // QA blocker #5: the flap used to lift + tilt as a floating
      // slab. It now hinges around its top edge: the pivot group
      // sits at the flap's top edge (y 1.04) and the flap geometry
      // hangs 0.42 below it, so rotation.x swings the bottom edge
      // forward like a lid — small lift (e*0.18) and max tilt -0.35.
      // flapExtra adds up to -0.95 rad so the interior preset can
      // open the lid ~75° and show the lining cavity.
      flapRef.current.position.set(0, 1.04 + e * 0.18 + flapExtra * 0.22, 0.52 + e * 0.15 + flapExtra * 0.1)
      flapRef.current.rotation.x = -0.06 - e * 0.35 - flapExtra * 0.95
    }
    if (handleRef.current) {
      handleRef.current.position.y = 0.86 + e * 0.35
    }
    if (claspRef.current) {
      claspRef.current.position.set(0, 0.24 + e * 0.1, 0.62 + e * 0.25)
    }
    if (strapGroupRef.current) {
      strapGroupRef.current.position.y = e * 0.35
      strapGroupRef.current.position.z = -e * 0.2
    }
    if (liningRef.current) {
      liningRef.current.position.y = 0.82 + e * 0.12
      liningRef.current.visible = true
    }
  })

  // GLB tote: the cloned scene carries the whole bag (body, flap,
  // pocket, piping, stitching, hardware, lining, strap, feet).
  // Falls through to the procedural rig if the GLB failed to load.
  if (isTote && glb) {
    return (
      <group scale={vScale}>
        <primitive object={glb.clone} />
      </group>
    )
  }

  return (
    <group scale={vScale}>
      {/* ---- Body: tapered structured tote ---- */}
      <mesh geometry={bodyGeo} material={mats.leather} castShadow receiveShadow />

      {/* ---- Lining: dark espresso interior, visible from above ---- */}
      <group ref={liningRef} position={[0, 0.82, 0]}>
        <mesh material={mats.lining}>
          <boxGeometry args={[1.92, 0.1, 0.68]} />
        </mesh>
        {/* inner front wall, so the opening reads as a real cavity */}
        <mesh material={mats.lining} position={[0, -0.14, 0.3]}>
          <boxGeometry args={[1.92, 0.3, 0.04]} />
        </mesh>
      </group>

      {/* ---- Front pocket, overlapping the body ---- */}
      {/* QA blocker #6: pulled off the body (z 0.47 -> 0.52) so a real
          shadow gap opens between pocket back and body face, with a
          darker welt rim (piping) and a shadow line along its top edge
          so it reads as a sewn pocket, not a sticker panel. */}
      <mesh geometry={pocketWeltGeo} material={mats.leatherDark} position={[0, -0.32, 0.49]} castShadow />
      <mesh geometry={pocketGeo} material={mats.leatherDark} position={[0, -0.32, 0.52]} castShadow />
      {/* shadow gap — dark strip bridging body face to pocket back
          along the pocket's top edge */}
      <mesh material={mats.lining} position={[0, 0.125, 0.44]}>
        <boxGeometry args={[1.68, 0.035, 0.12]} />
      </mesh>

      {/* ---- Flap: overlaps body + pocket with a visible seam gap ---- */}
      {/* Pivot group sits at the flap's TOP EDGE (y 1.04); the flap
          hangs 0.42 below it so explode rotation hinges the lid open
          instead of lifting it as a floating slab (blocker #5). */}
      <group ref={flapRef} position={[0, 1.04, 0.52]} rotation={[-0.06, 0, 0]}>
        <group position={[0, -0.42, 0]}>
          <mesh geometry={flapGeo} material={mats.leather} castShadow />
          {/* gold medallion on the flap — QA blocker #1: the old flat
              cylinder face mirrored the dark room (bronze disc) or
              blew out under the key (white circle). Now a DOMED face
              (flattened hemisphere, normals fanning across the env)
              in the dedicated low-env goldMedallion material, tilted
              -0.15 toward the key light, so it holds champagne tone
              at every angle. goldDark ring kept. */}
          <group position={[0, 0.12, 0.08]} rotation={[-0.15, 0, 0]}>
            <mesh material={mats.goldDark} position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.155, 0.155, 0.03, 32]} />
            </mesh>
            <mesh material={mats.goldMedallion} position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.45, 1]}>
              <sphereGeometry args={[0.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <mesh material={mats.goldDark} position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.15, 0.018, 10, 40]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ---- Clasp: turn-lock at the flap's lower edge ---- */}
      {/* QA blocker #2: flat box + flat disc faces read as a brown
          cardboard tag. The whole clasp is tilted -0.18 toward the
          key light / front wash, the turn-lock disc is now a DOMED
          cap (flattened hemisphere) in the hotter goldClasp material
          (envMapIntensity 1.8), and the slot bar sits across the dome. */}
      <group ref={claspRef} position={[0, 0.24, 0.62]} rotation={[-0.18, 0, 0]}>
        <mesh material={mats.goldClasp} castShadow>
          <boxGeometry args={[0.36, 0.2, 0.06]} />
        </mesh>
        <mesh material={mats.goldClasp} position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[0.085, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh material={mats.goldDark} position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.085, 0.012, 8, 28]} />
        </mesh>
        <mesh material={mats.goldDark} position={[0, 0, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.12, 0.025, 0.02]} />
        </mesh>
      </group>

      {/* ---- Top handle: leather torus arc + gold rings ----
          (clutch / crossbody variants: no top handle. Top-handle
          variant: short handles — the arc is flattened via
          handleScale.) ---- */}
      {showHandle && (
      <group ref={handleRef} position={[0, 0.86, 0]} scale={handleScale}>
        <mesh material={mats.leather} castShadow>
          <torusGeometry args={[0.72, 0.085, 14, 48, Math.PI]} />
        </mesh>
        {/* handle stitch line — thin dashed strip following the arc's base */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh material={mats.gold} position={[side * 0.72, -0.02, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.13, 0.032, 10, 28]} />
            </mesh>
            <mesh material={mats.leatherDark} position={[side * 0.72, -0.06, 0]}>
              <boxGeometry args={[0.2, 0.22, 0.16]} />
            </mesh>
          </group>
        ))}
      </group>
      )}

      {/* ---- Shoulder strap: long arc behind the handle ----
          (clutch / top-handle / mini variants: no strap. Crossbody
          variant: long strap — the strap group is stretched in y
          via strapScale.) ---- */}
      {showStrap && (
      <group ref={strapGroupRef} scale={strapScale}>
        <mesh geometry={strapGeo} material={mats.leatherDark} castShadow />
        {[-1, 1].map((side) => (
          <mesh key={side} material={mats.gold} position={[side * 1.08, 0.72, -0.05]}>
            <torusGeometry args={[0.09, 0.025, 10, 24]} />
          </mesh>
        ))}
      </group>
      )}

      {/* ---- Gold feet ---- */}
      {[
        [-0.85, -0.28],
        [0.85, -0.28],
        [-0.85, 0.28],
        [0.85, 0.28],
      ].map(([x, z], i) => (
        <mesh key={i} material={mats.gold} position={[x, -0.94, z]} castShadow>
          <cylinderGeometry args={[0.06, 0.075, 0.07, 20]} />
        </mesh>
      ))}

      {/* ---- Stitching: dashed texture strips (texture first, per plan) ---- */}
      {/* flap lower edge */}
      <mesh position={[0, 0.2, 0.6]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1.86, 0.055]} />
        <meshStandardMaterial map={stitchTexFlap} transparent roughness={0.7} metalness={0} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* pocket top edge — sits just in front of the pocket face
          (now z 0.595 after the blocker-#6 pull-off), so the seam
          actually lands on the pocket edge with the shadow line
          behind it */}
      <mesh position={[0, 0.1, 0.6]}>
        <planeGeometry args={[1.6, 0.055]} />
        <meshStandardMaterial map={stitchTexPocket} transparent roughness={0.7} metalness={0} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* body top edge, left + right */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.06, 0.86, 0]} rotation={[0, side * (Math.PI / 2), 0]}>
          <planeGeometry args={[0.8, 0.055]} />
          <meshStandardMaterial map={stitchTex} transparent roughness={0.7} metalness={0} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
    </group>
  )
}
