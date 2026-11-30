import { useCallback, useEffect, useRef, useState } from 'react'
import {
  COLLECTION,
  CAMERA_PRESETS,
  COLOURWAY_OPTIONS,
  FINISH_OPTIONS,
  HARDWARE_OPTIONS,
  LIGHTING_OPTIONS,
  LIGHT_INTENSITY,
} from '../data/collection.js'
import { WHATSAPP_CONFIGURED, whatsappLink } from '../data/config.js'
import { buildOrderMessage } from './WhatsAppOrder.jsx'

/**
 * Studio — the film's Scene 6 landing extended into an interactive
 * studio. It is a section AFTER the 900vh scroll film, not a separate
 * page, and it keeps the SAME 3D canvas: App's fixed
 * .studio-canvas-layer (visible only while this section is engaged),
 * so this section scrolls over it and the bag stays visible through
 * the transparent stage area above the ivory control panel. No second
 * <Canvas> is ever mounted here.
 *
 * Every control calls the real 3D scene API — window.__zuniaScene /
 * sceneRef — at click time (never cached, so a scene update that lands
 * later is picked up with no DOM change). If a method does not exist
 * yet, the control still updates the configurator state (the live
 * summary is real DOM state) and the missing method is recorded:
 * shown once in the quiet caption below the controls, logged to the
 * console, and exposed on window.__zuniaStudio for QA. Nothing is
 * faked as a 3D effect that did not happen.
 *
 * Contract method names (the 3D-interaction agent's API — verified
 * against src/components/HandbagCanvas.jsx + src/three/materials.js
 * + src/three/SceneRig.jsx, 2026-11-30):
 *   setStudioMode('studio'|'film') — enter/exit the studio mode
 *     (also enterStudio()/exitStudio()/getStudioMode()). The studio
 *     section enters the mode via IntersectionObserver below and
 *     exits when the user scrolls back into the film; the rig parks
 *     the scroll film, re-centres the hero bag, and blends back on
 *     exit. setPreset auto-enters studio mode if called in film mode.
 *   setPreset(name)            — 'front' | 'three-quarter' | 'side' |
 *                                'back' | 'top' | 'macro-clasp' |
 *                                'macro-stitching' | 'interior'
 *   setColourway(name)         — 'champagne' | 'espresso' | 'noir'
 *                                (already live — see HandbagCanvas.jsx)
 *   setHardware('gold'|'silver')
 *   setLighting(preset)        — canonical 'warm' | 'evening' |
 *                                'daylight'; 'studio-warm' is accepted
 *                                as an alias for 'warm'
 *   setLightIntensity(v)       — 0.5..1.5, 1 = preset default, clamped
 *   setFinish(name)            — canonical 'premium' | 'suede' |
 *                                'matte' | 'glossy'; 'premium-leather'
 *                                and 'smooth-matte' are accepted aliases
 * Names are forgiving (case/space/underscore-insensitive); the
 * panel's ids above are the canonical ones the 3D side documents.
 *
 * Selection is shared with the film: selectedBag / onSelectBag come
 * from App.jsx (the same state + selectedRef the Scene 6 panel and
 * the 3D rig read). Changing the bag resets the colourway to that
 * bag's own default colourway.
 *
 * WhatsApp: the order button reads the business number from
 * config.js (WHATSAPP_CONFIGURED / whatsappLink) and opens wa.me
 * with the selected bag's prefilled order message (same
 * buildOrderMessage format as the order section — name + colour +
 * qty 1 + price each). Disabled with plain "Order on WhatsApp"
 * text only if the number were ever removed from config.js.
 *
 * Reduced motion: no auto-rotate anywhere in this component (there
 * is none in the film either); the panel entrance is a fade only,
 * disabled under prefers-reduced-motion (see index.css).
 */

const STUDIO_METHODS = [
  'setStudioMode',
  'setPreset',
  'setColourway',
  'setHardware',
  'setLighting',
  'setLightIntensity',
  'setFinish',
]

const defaultColourwayFor = (bagId) => {
  const bag = COLLECTION.find((b) => b.id === bagId) || COLLECTION[0]
  return (bag.colourway || 'Champagne').toLowerCase()
}

export default function Studio({ selectedBag, onSelectBag, sceneRef }) {
  const bag = COLLECTION.find((b) => b.id === selectedBag) || COLLECTION[0]
  const [colourway, setColourwayState] = useState(() => defaultColourwayFor(selectedBag))
  const [hardware, setHardwareState] = useState('gold')
  const [lighting, setLightingState] = useState('studio-warm')
  const [intensity, setIntensityState] = useState(LIGHT_INTENSITY.default)
  const [finish, setFinishState] = useState('premium-leather')
  const [preset, setPresetState] = useState(null)
  // Methods the scene API does not expose (yet). Populated by the
  // mount probe and by every attempted call — cleared the moment a
  // call succeeds, so a late-landing API lights the UI up by itself.
  const [missing, setMissing] = useState([])
  // The caption below reports CONFIRMED missing methods only: it
  // stays hidden until the probe has actually seen the scene API
  // (or given up after its tries), so a slow canvas load never
  // flashes a "missing" warning for methods that simply have not
  // mounted yet.
  const [probeSettled, setProbeSettled] = useState(false)
  const syncedRef = useRef(false)
  // Keep the latest state in a ref so the mount probe can re-apply
  // the whole configuration once, when the scene API first appears.
  const stateRef = useRef({ colourway, hardware, lighting, intensity, finish, preset })
  stateRef.current = { colourway, hardware, lighting, intensity, finish, preset }

  const getScene = useCallback(() => {
    if (typeof window === 'undefined') return null
    return sceneRef?.current || window.__zuniaScene || null
  }, [sceneRef])

  /* One call site for every control. Returns true only when a real
     scene method ran; otherwise records the missing method exactly. */
  const callScene = useCallback(
    (method, ...args) => {
      const api = getScene()
      if (api && typeof api[method] === 'function') {
        try {
          api[method](...args)
        } catch (err) {
          console.warn(`[ZUNIA studio] ${method} threw:`, err)
          return false
        }
        setMissing((prev) => (prev.includes(method) ? prev.filter((m) => m !== method) : prev))
        return true
      }
      setMissing((prev) => (prev.includes(method) ? prev : [...prev, method]))
      return false
    },
    [getScene],
  )

  /* Mount probe: the canvas chunk loads lazily, so the API may not
     exist on first paint. Poll briefly; the moment it appears, apply
     the whole current configuration once, then stop polling. */
  useEffect(() => {
    if (syncedRef.current) return undefined
    let tries = 0
    const id = window.setInterval(() => {
      tries += 1
      const api = getScene()
      if (api) {
        window.clearInterval(id)
        syncedRef.current = true
        setProbeSettled(true)
        const s = stateRef.current
        const found = []
        const gone = []
        STUDIO_METHODS.forEach((m) => {
          if (typeof api[m] === 'function') found.push(m)
          else gone.push(m)
        })
        setMissing(gone)
        if (found.length > 0) {
          // Apply in a fixed order so the scene ends in this state.
          // Each call is guarded on its own: one rejecting method
          // (bad name, mid-landing API) must not abort the rest.
          const apply = (method, ...args) => {
            if (!found.includes(method)) return
            try {
              api[method](...args)
            } catch (err) {
              console.warn(`[ZUNIA studio] ${method} threw on sync:`, err)
              setMissing((prev) => (prev.includes(method) ? prev : [...prev, method]))
            }
          }
          apply('setColourway', s.colourway)
          apply('setHardware', s.hardware)
          apply('setLighting', s.lighting)
          apply('setLightIntensity', s.intensity)
          apply('setFinish', s.finish)
          if (s.preset) apply('setPreset', s.preset)
        }
        return
      }
      if (tries >= 60) {
        // ~30 s with no scene API at all (canvas failed / no WebGL):
        // every method is missing; the caption below says so. The
        // cap is generous on purpose: the canvas chunk loads lazily
        // and the mount effects below already record any call made
        // before it arrives — the probe reconciles once it lands.
        window.clearInterval(id)
        setProbeSettled(true)
        setMissing(STUDIO_METHODS)
      }
    }, 500)
    return () => window.clearInterval(id)
  }, [getScene])

  /* Studio mode follows the section: once ~5% of the studio is
     on screen the rig parks the film and hands the camera to the
     user (drag orbit + pinch zoom live on the canvas); scrolling
     back into the film exits the mode and the rig blends back to
     the film pose. On first paint the section is off-screen, so the
     observer's first call is the no-op exit while in film mode.
     D8: the old 0.2 threshold could never engage on short
     viewports — the section is 1,213 px tall at desktop and taller
     on narrow screens, so a 300 px viewport cannot show 20% of it.
     0.05 engages once ~60 px of the section is visible. C1: the
     old 10% bottom rootMargin counted the section ~80 px before it
     entered the viewport, so at the film's exact end (studio top
     at the viewport bottom, ratio 0) studio mode already engaged
     and the S6 panel was hidden while the film parked at t≈0.93.
     rootMargin is now 0 on every side: the mode flips only once
     ~5% of the section is REALLY visible (~61 px of scroll into
     the studio), so the S6 panel stays visible and clickable at
     progress 1. D8 still holds — the 0.05 threshold is unchanged
     and 60 px fits even a 300 px viewport. The same callback is
     the single source of studio-mode truth for the DOM too (D2): it writes
     documentElement.dataset.studioMode, and index.css hides the
     S6 collection panel + hero copy while it reads "studio"
     (the !important rules there beat the film ScrollTrigger's
     inline opacity/pointer-events, which keep writing t=1 values
     while the studio scrolls). No second mode system exists. */
  const sectionRef = useRef(null)
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        const mode = entry.intersectionRatio >= 0.05 ? 'studio' : 'film'
        document.documentElement.dataset.studioMode = mode
        callScene('setStudioMode', mode)
      },
      { threshold: [0, 0.05], rootMargin: '0px 0px 0px 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      delete document.documentElement.dataset.studioMode
    }
  }, [callScene])

  /* QA handle: live studio state + exactly which scene methods are
     missing, so a re-check needs no guessing. */
  useEffect(() => {
    window.__zuniaStudio = {
      getState: () => ({
        bag: bag.id,
        colourway,
        hardware,
        lighting,
        intensity,
        finish,
        preset,
      }),
      getMissingApi: () => [...missing],
    }
    return () => {
      delete window.__zuniaStudio
    }
  }, [bag.id, colourway, hardware, lighting, intensity, finish, preset, missing])

  /* Bag change (from the film's Scene 6 panel or from this panel):
     the colourway follows the bag — each bag opens in its own
     default colourway — and the active camera preset reframes the
     new bag at the same angle. */
  useEffect(() => {
    const cw = defaultColourwayFor(selectedBag)
    setColourwayState(cw)
    callScene('setColourway', cw)
    if (preset) callScene('setPreset', preset)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBag])

  const pickPreset = (id) => {
    setPresetState(id)
    callScene('setPreset', id)
  }
  const pickColourway = (id) => {
    setColourwayState(id)
    callScene('setColourway', id)
  }
  const pickHardware = (id) => {
    setHardwareState(id)
    callScene('setHardware', id)
  }
  const pickLighting = (id) => {
    setLightingState(id)
    callScene('setLighting', id)
  }
  const pickIntensity = (v) => {
    setIntensityState(v)
    callScene('setLightIntensity', v)
  }
  const pickFinish = (id) => {
    setFinishState(id)
    callScene('setFinish', id)
  }

  const colourLabel = (COLOURWAY_OPTIONS.find((c) => c.id === colourway) || COLOURWAY_OPTIONS[0]).label
  const finishLabel = (FINISH_OPTIONS.find((f) => f.id === finish) || FINISH_OPTIONS[0]).label
  const hardwareLabel = (HARDWARE_OPTIONS.find((h) => h.id === hardware) || HARDWARE_OPTIONS[0]).label
  /* Order link for the currently selected bag in the chosen colour —
     same prefilled message format as the order section (qty 1, price
     each). Null only if the number is ever removed from config.js. */
  const orderLink = WHATSAPP_CONFIGURED
    ? whatsappLink(buildOrderMessage(bag, colourLabel, 1))
    : null
  const pending = missing.filter((m) => m !== 'setColourway')

  return (
    <section
      id="studio"
      ref={sectionRef}
      className="studio-section relative z-10"
      aria-label="ZUNIA studio — customise your bag"
    >
      {/* Stage: transparent — the studio canvas layer shows through
          here, so the bag stays in view above the control panel. The
          hints sit just below the persistent top bar, clear of the
          Scene 6 panel sliding underneath. pointer-events-none (D1):
          the stage and hints are text only — drag/wheel must pass
          through them to the canvas. The section itself is also
          pointer-events-none in index.css; only the ivory panel
          below re-enables pointer events. */}
      <div className="studio-stage pointer-events-none" aria-hidden="false">
        <div className="studio-hints pointer-events-none">
          <p className="studio-hint">
            <span className="studio-hint-icon" aria-hidden="true">↔</span>
            Drag to rotate
          </p>
          <p className="studio-hint">
            <span className="studio-hint-icon" aria-hidden="true">⤢</span>
            Pinch or scroll to zoom
          </p>
        </div>
      </div>

      {/* Control panel — warm ivory sheet over the dark film.
          pointer-events-auto: the one interactive island inside the
          pointer-events-none studio section (D1) — its buttons,
          swatches and slider inherit `auto` from here. */}
      <div className="studio-panel pointer-events-auto">
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-8 md:px-12 md:pb-14 md:pt-10">
          <p className="text-center font-body text-[0.65rem] font-light tracking-[0.35em] text-bronze">
            THE STUDIO
          </p>
          <h2 className="mt-2 text-center font-display text-4xl font-light leading-tight text-espresso md:text-5xl">
            Make it yours.
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-center font-body text-sm font-light leading-relaxed text-espresso/70 md:text-base">
            Turn the bag, choose a colour, a finish and a light — then order on WhatsApp.
          </p>

          {/* Live summary — bag + colour + finish + price, always current. */}
          <p className="mt-6 text-center font-body text-sm leading-relaxed text-espresso md:text-base" aria-live="polite">
            <span className="font-display text-xl text-espresso md:text-2xl">{bag.name}</span>
            <span className="mx-2 text-gold" aria-hidden="true">·</span>
            {colourLabel}
            <span className="mx-2 text-gold" aria-hidden="true">·</span>
            {finishLabel}
            <span className="mx-2 text-gold" aria-hidden="true">·</span>
            <span className="font-normal tracking-[0.08em] text-bronze">{bag.price}</span>
          </p>
          <p className="mt-1 text-center font-body text-[0.65rem] font-light leading-relaxed text-espresso/50">
            {hardwareLabel} hardware · Prices shown are placeholders — final prices to be confirmed.
          </p>

          {/* The bag — shared selection with the film. */}
          <fieldset className="mt-8">
            <legend className="font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
              The bag
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 md:gap-3">
              {COLLECTION.map((b) => {
                const active = b.id === bag.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBag(b.id)}
                    aria-pressed={active}
                    className={`studio-bag-btn ${active ? 'is-active' : ''}`}
                  >
                    <span className="block font-display text-lg leading-snug text-espresso md:text-xl">
                      {b.name}
                    </span>
                    <span className="mt-1 block font-body text-xs font-light leading-snug text-espresso/65">
                      {b.line}
                    </span>
                    <span className="mt-2 block font-body text-xs font-normal tracking-[0.08em] text-bronze">
                      {b.price}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-12">
            {/* Camera presets */}
            <fieldset>
              <legend className="font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
                Camera
              </legend>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {CAMERA_PRESETS.map((p) => {
                  const active = preset === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => pickPreset(p.id)}
                      aria-pressed={active}
                      className={`studio-chip ${active ? 'is-active' : ''}`}
                    >
                      {p.label}
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 font-body text-xs font-light leading-relaxed text-espresso/55">
                Eight angles on the bag — front, three-quarter, side, back, top, and three macros.
              </p>

              {/* Lighting */}
              <div className="mt-8 font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
                Lighting
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Lighting preset">
                {LIGHTING_OPTIONS.map((l) => {
                  const active = lighting === l.id
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => pickLighting(l.id)}
                      aria-pressed={active}
                      className={`studio-chip ${active ? 'is-active' : ''}`}
                    >
                      {l.label}
                    </button>
                  )
                })}
              </div>
              <div className="mt-5">
                <label htmlFor="studio-light-intensity" className="flex items-baseline justify-between font-body text-xs font-light text-espresso/70">
                  <span>Light intensity</span>
                  <span className="font-normal tabular-nums text-bronze">{intensity.toFixed(2)}×</span>
                </label>
                <input
                  id="studio-light-intensity"
                  type="range"
                  min={LIGHT_INTENSITY.min}
                  max={LIGHT_INTENSITY.max}
                  step={LIGHT_INTENSITY.step}
                  value={intensity}
                  onChange={(e) => pickIntensity(parseFloat(e.target.value))}
                  className="studio-range mt-2 w-full"
                  aria-label="Light intensity"
                />
              </div>
            </fieldset>

            {/* Colour, hardware, finish */}
            <div>
              <fieldset>
                <legend className="font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
                  Colourway
                </legend>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Colourway">
                  {COLOURWAY_OPTIONS.map((c) => {
                    const active = colourway === c.id
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickColourway(c.id)}
                        aria-pressed={active}
                        className={`studio-swatch ${active ? 'is-active' : ''}`}
                      >
                        <span
                          aria-hidden="true"
                          className="studio-swatch-dot"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="mt-8">
                <legend className="font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
                  Hardware
                </legend>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Hardware finish">
                  {HARDWARE_OPTIONS.map((h) => {
                    const active = hardware === h.id
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => pickHardware(h.id)}
                        aria-pressed={active}
                        className={`studio-chip ${active ? 'is-active' : ''}`}
                      >
                        {h.label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="mt-8">
                <legend className="font-body text-[0.65rem] font-medium uppercase tracking-[0.3em] text-bronze">
                  Finish
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {FINISH_OPTIONS.map((f) => {
                    const active = finish === f.id
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => pickFinish(f.id)}
                        aria-pressed={active}
                        className={`studio-chip ${active ? 'is-active' : ''}`}
                      >
                        {f.label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </div>
          </div>

          {/* Order — opens wa.me with the selected bag + colour prefilled. */}
          <div className="mt-10 flex flex-col items-center gap-2 border-t border-espresso/10 pt-8">
            {orderLink ? (
              <a
                href={orderLink}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-whatsapp is-live"
              >
                Order on WhatsApp
              </a>
            ) : (
              <button type="button" disabled className="studio-whatsapp">
                Order on WhatsApp
              </button>
            )}
            <p className="text-center font-body text-[0.65rem] font-light leading-relaxed text-espresso/50">
              {bag.name} in {colourLabel} · {finishLabel} · {bag.price}
            </p>
            {probeSettled && pending.length > 0 && (
              <p className="mt-2 max-w-md text-center font-body text-[0.65rem] font-light leading-relaxed text-espresso/55">
                Camera, hardware, lighting and finish controls will drive the 3D bag once the studio
                scene update lands — colour changes already work. Missing: {pending.join(', ')}.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
