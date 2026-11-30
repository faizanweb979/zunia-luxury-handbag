import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import SceneRig, {
  createStudioState,
  startOrbitTween,
  normalizePresetName,
  CAMERA_PRESETS,
  CAMERA_PRESET_NAMES,
  FOCUS_POSES,
  LIGHTING_PRESET_NAMES,
} from '../three/SceneRig.jsx'
import { webglSupported, prefersReducedMotion, isCoarsePointer } from '../three/webgl.js'
import { COLOURWAY_NAMES, HARDWARE_NAMES, FINISH_NAMES, normalizeHardwareName, normalizeFinishName, normalizeLightingName } from '../three/materials.js'

/**
 * HandbagCanvas — the only component the DOM agent needs.
 *
 * Props:
 *   progressRef  React ref { current: 0..1 } — scroll progress.
 *                Written by the DOM scroll director (Lenis + GSAP
 *                ScrollTrigger); read in useFrame. No re-renders.
 *   pointerRef   React ref { x: -1..1, y: -1..1 } — mouse parallax.
 *   colourway    'champagne' | 'espresso' | 'noir' (default 'champagne')
 *   hardware     'gold' | 'silver' (default 'gold') — studio only
 *   finish       'premium' | 'suede' | 'matte' | 'glossy'
 *                (default 'premium') — studio only
 *   onColourwayChange(name) — optional, mirrors colourway state out.
 *   onHardwareChange(name) / onFinishChange(name) — same mirrors.
 *   sceneRef     React ref — receives the imperative API (below).
 *   className    wrapper class (default: absolute inset-0).
 *
 * Behaviour:
 *   - DPR capped [1,2], [1,1.75] on coarse pointers / mobile.
 *   - Renderer pauses when the canvas scrolls off-screen
 *     (IntersectionObserver -> frameloop 'never' / 'always').
 *   - prefers-reduced-motion -> static framed shot (t = 0), no idle
 *     float, no parallax (handled inside SceneRig).
 *   - WebGL unavailable -> static CSS-gradient fallback div
 *     (.zunia-fallback); the DOM agent can also probe with the
 *     exported `webglSupported()` before mounting.
 *   - ACESFilmicToneMapping, exposure 1.1, PCFSoft shadows.
 *   - No postprocessing / bloom: fog + focus pull only (see README).
 *
 * INTERACTIVE STUDIO (one Canvas / one scene — no second runtime):
 * The studio is a MODE of the same rig. The DOM agent renders the
 * studio UI (buttons/sliders) and drives the scene through the
 * imperative API below. Entering studio parks the scroll film
 * (progress held) and hands the camera to the user; leaving blends
 * back to the film pose, damped, with no jump.
 *
 *   sceneRef.current.setStudioMode('studio')   // enter the studio
 *   sceneRef.current.setStudioMode('film')     // back to the film
 *   sceneRef.current.getStudioMode()           // -> 'film'|'studio'
 *   sceneRef.current.enterStudio() / exitStudio()  // aliases
 *   sceneRef.current.setPreset('macro-clasp')  // 8 presets, ~0.9 s
 *   sceneRef.current.getPreset()               // last preset, or null
 *   sceneRef.current.getPresets()              // ['front', ...] names
 *   sceneRef.current.setColourway('noir')      // + camera to grain
 *   sceneRef.current.setHardware('silver')     // + camera to clasp
 *   sceneRef.current.setFinish('suede')
 *   sceneRef.current.setLighting('evening')    // 'warm'|'evening'|'daylight'
 *   sceneRef.current.setLightIntensity(1.2)    // 0.5..1.5, clamped
 *   sceneRef.current.getHardware() / getFinish() / getLighting()
 *   sceneRef.current.getLightIntensity()
 * Names are forgiving and match the DOM studio panel's ids
 * (src/data/collection.js): lighting accepts 'studio-warm' as well
 * as 'warm'; finishes accept 'premium-leather' and 'smooth-matte'
 * as well as 'premium' / 'matte'; presets accept 'Front', '3/4',
 * 'macro clasp', 'Macro Stitching', 'Interior'. get* returns the
 * short canonical key ('warm', 'premium', 'matte').
 * Reduced motion: no auto-rotate, no drag inertia, preset tweens
 * snap instantly, static framed shot.
 */

export { webglSupported, COLOURWAY_NAMES, HARDWARE_NAMES, FINISH_NAMES, CAMERA_PRESET_NAMES, LIGHTING_PRESET_NAMES }

export default function HandbagCanvas({
  progressRef,
  pointerRef,
  colourway: colourwayProp = 'champagne',
  hardware: hardwareProp = 'gold',
  finish: finishProp = 'premium',
  onColourwayChange,
  onHardwareChange,
  onFinishChange,
  sceneRef,
  selectedRef,
  className = 'absolute inset-0',
}) {
  const supported = useMemo(() => webglSupported(), [])
  const reduced = useMemo(() => prefersReducedMotion(), [])
  const dpr = useMemo(() => (isCoarsePointer() ? [1, 1.75] : [1, 2]), [])

  const internalProgress = useRef({ current: 0 })
  const internalPointer = useRef({ x: 0, y: 0 })
  const progress = progressRef || internalProgress
  const pointer = pointerRef || internalPointer

  // ONE mutable studio state object, owned here, read by SceneRig
  // every frame (no React state per frame anywhere in the studio).
  const studioState = useRef(null)
  if (!studioState.current) studioState.current = createStudioState()

  const [colourway, setColourwayState] = useState(() => (typeof colourwayProp === 'string' ? colourwayProp.toLowerCase().trim() : colourwayProp))
  const colourwayRef = useRef(colourway)
  colourwayRef.current = colourway
  const [hardware, setHardwareState] = useState(() => normalizeHardwareName(hardwareProp))
  const hardwareRef = useRef(hardware)
  hardwareRef.current = hardware
  const [finish, setFinishState] = useState(() => normalizeFinishName(finishProp))
  const finishRef = useRef(finish)
  finishRef.current = finish

  useEffect(() => {
    setColourwayState(typeof colourwayProp === 'string' ? colourwayProp.toLowerCase().trim() : colourwayProp)
  }, [colourwayProp])
  useEffect(() => {
    setHardwareState(normalizeHardwareName(hardwareProp))
  }, [hardwareProp])
  useEffect(() => {
    setFinishState(normalizeFinishName(finishProp))
  }, [finishProp])

  // Imperative API for the DOM agent / QA / reel capture.
  useEffect(() => {
    if (!sceneRef) return
    const studio = studioState.current
    // Focus the camera on a part after a swap — studio only, damped
    // preset-style tween; afterwards control returns to the user.
    const focusPart = (part) => {
      if (studio.mode !== 'studio') return
      const pose = FOCUS_POSES[part]
      if (!pose) return
      if (studio.needsOrbitInit) {
        // Orbit not captured yet — tween once the first studio
        // frame has initialised it (see SceneRig pendingFocus).
        studio.pendingFocus = part
        return
      }
      studio.preset = null
      startOrbitTween(studio, pose)
    }
    // Enter studio from film: the rig captures the live film pose
    // as the orbit start on the next frame (no jump).
    const enterStudio = () => {
      if (studio.mode === 'studio') return
      studio.mode = 'studio'
      studio.needsOrbitInit = true
      studio.tween = null
      studio.pendingPreset = null
      studio.pendingFocus = null
      studio.lastInteract = performance.now()
    }
    sceneRef.current = {
      setProgress(v) {
        progress.current = Math.min(1, Math.max(0, v))
      },
      getProgress() {
        return progress.current
      },
      setColourway(name) {
        const key = typeof name === 'string' ? name.toLowerCase().trim() : name
        if (!COLOURWAY_NAMES.includes(key)) {
          throw new Error(`Unknown colourway "${name}". Known: ${COLOURWAY_NAMES.join(', ')}`)
        }
        setColourwayState(key)
        onColourwayChange?.(key)
        focusPart('leather')
      },
      getColourway() {
        return colourwayRef.current
      },
      // ---- Studio mode ----
      setStudioMode(mode) {
        if (mode !== 'film' && mode !== 'studio') {
          throw new Error(`Unknown studio mode "${mode}". Known: film, studio`)
        }
        if (mode === 'studio') enterStudio()
        else if (studio.mode === 'studio') {
          studio.mode = 'film'
          studio.tween = null
          studio.pendingPreset = null
          studio.pendingFocus = null
          studio.flapOpen = 0 // interior lid closes as the film resumes
          studio.lastInteract = performance.now()
        }
      },
      getStudioMode() {
        return studio.mode
      },
      enterStudio,
      exitStudio() {
        sceneRef.current.setStudioMode('film')
      },
      // ---- Camera presets (8) ----
      setPreset(name) {
        const key = normalizePresetName(name)
        const preset = CAMERA_PRESETS[key]
        if (!preset) {
          throw new Error(`Unknown preset "${name}". Known: ${CAMERA_PRESET_NAMES.join(', ')}`)
        }
        if (studio.mode !== 'studio') {
          // Auto-enter: the orbit is initialised from the live film
          // pose on the next frame, then this preset tweens in.
          enterStudio()
        }
        if (studio.needsOrbitInit) {
          studio.pendingPreset = key
          studio.preset = key
          return
        }
        studio.preset = key
        startOrbitTween(studio, preset)
      },
      getPreset() {
        return studio.preset
      },
      getPresets() {
        return [...CAMERA_PRESET_NAMES]
      },
      // ---- Colour / hardware / finish (LIVE material swaps) ----
      setHardware(name) {
        const key = normalizeHardwareName(name)
        if (!HARDWARE_NAMES.includes(key)) {
          throw new Error(`Unknown hardware "${name}". Known: ${HARDWARE_NAMES.join(', ')}`)
        }
        setHardwareState(key)
        onHardwareChange?.(key)
        focusPart('hardware')
      },
      getHardware() {
        return hardwareRef.current
      },
      setFinish(name) {
        const key = normalizeFinishName(name)
        if (!FINISH_NAMES.includes(key)) {
          throw new Error(`Unknown finish "${name}". Known: ${FINISH_NAMES.join(', ')} (also 'premium-leather', 'smooth-matte')`)
        }
        setFinishState(key)
        onFinishChange?.(key)
      },
      getFinish() {
        return finishRef.current
      },
      // ---- Studio lighting ----
      setLighting(preset) {
        const key = normalizeLightingName(preset)
        if (!LIGHTING_PRESET_NAMES.includes(key)) {
          throw new Error(`Unknown lighting preset "${preset}". Known: ${LIGHTING_PRESET_NAMES.join(', ')} (also 'studio-warm')`)
        }
        studio.lighting = key
      },
      getLighting() {
        return studio.lighting
      },
      setLightIntensity(v) {
        studio.lightIntensity = Math.min(1.5, Math.max(0.5, Number(v) || 1))
      },
      getLightIntensity() {
        return studio.lightIntensity
      },
    }
    // Debug handle for QA / reel capture (documented, read-only-ish).
    window.__zuniaScene = sceneRef.current
    return () => {
      if (window.__zuniaScene === sceneRef.current) delete window.__zuniaScene
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneRef])

  // Pause the renderer when off-screen.
  const wrapRef = useRef(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (!supported) {
    return (
      <div
        ref={wrapRef}
        className={`zunia-fallback ${className}`}
        role="img"
        aria-label="ZUNIA Aurelle Tote — luxury handbag in champagne gold light (static image fallback; WebGL unavailable)"
        data-webgl="unsupported"
      />
    )
  }

  return (
    <div ref={wrapRef} className={className} data-webgl="supported">
      <Canvas
        shadows
        dpr={dpr}
        frameloop={visible ? 'always' : 'never'}
        camera={{ fov: 38, near: 0.1, far: 60, position: [0, 0.3, 8.4] }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.1
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        {/* Suspense: useGLTF suspends on the first GLB load — without
            this boundary the first hero paint would crash the Canvas. */}
        <Suspense fallback={null}>
          <SceneRig progressRef={progress} pointerRef={pointer} colourway={colourway} selectedRef={selectedRef} studioRef={studioState} hardware={hardware} finish={finish} />
        </Suspense>
      </Canvas>
      {reduced && (
        <span className="sr-only">Static hero image: motion reduced by user preference.</span>
      )}
    </div>
  )
}
