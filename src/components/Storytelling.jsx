import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BRAND, STORY_MOMENTS } from '../data/brand.js'

gsap.registerPlugin(ScrollTrigger)

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Storytelling — Section 6, "Heritage and craft"
 * (CREATIVE-DIRECTION.md §6). The brand story, told with the live
 * 3D model and almost no words: the two locked lines
 * ("Crafted to Be Remembered." / "Where timeless design meets
 * modern elegance.") plus one neutral line about the design
 * language (src/data/brand.js). No invented facts — brand.js
 * `facts` is EMPTY BY DESIGN until Faizan supplies one.
 *
 * IMAGERY — HONEST NOTE. There are no editorial stills in this
 * build: no photographs, no Flow stills, no stock photos, no AI
 * stills. Each moment's "image" is the LIVE 3D render itself —
 * the stage is a transparent window onto App's fixed
 * .studio-canvas-layer (the S6 trio at t=1), and scrolling a
 * moment into view drives the rig to a macro camera preset
 * (grain/stitch, clasp, interior) through the sceneRef API — the
 * same imperative API the studio uses
 * (src/components/HandbagCanvas.jsx). The camera tween between
 * presets IS the image transition; no second <Canvas> is ever
 * mounted. The stage is labelled "Live 3D render" on the page so
 * nobody mistakes it for a photograph — and the label flips to
 * "Static frame · 3D unavailable" if the
 * scene API never appears (no WebGL / chunk failed), in which
 * case no preset is ever called.
 *
 * The one non-3D image is the Material Study panel: a 2D canvas
 * that draws the ACTUAL procedural grain (makeLeatherGrainTexture)
 * and stitch strip (makeStitchTexture) from src/three/textures.js
 * — the same generator the 3D leather wears — colourised the way
 * the material colourises it (multiply with the champagne leather
 * tone). It is labelled as procedural, not a photograph.
 *
 * MODE — the section follows the studio's lifecycle (Studio.jsx):
 * a macro preset auto-enters studio mode (the rig parks the film,
 * re-centres the hero bag, blends the camera over ~0.9 s); the
 * section-level observer exits back to film mode when the whole
 * section leaves view, so the collection editorial above reads
 * the film trio again when the user scrolls back up. The studio
 * and collection sections never fight this: neither is adjacent
 * to this one, and the collection never touches studio mode.
 * dataset.storytelling mirrors the collection's dataset.editorial
 * mechanism (one mechanism, no second mode system): while it
 * reads "in-view", index.css hides every hero-viewport layer
 * EXCEPT the canvas, so the S6 panel / top bar / hero copy never
 * show through the transparent stage windows.
 *
 * MOTION — same language as the collection editorial (power3.out,
 * ~1.1–1.3 s, clip-path + scale-from-inside on the stage frames,
 * slow scrubbed drift, cursor tilt on fine pointers). Content is
 * visible by default; GSAP only hides it when it is about to
 * reveal it. Reduced motion: no GSAP at all — everything lands
 * in its final state, fades only. Presets are STILL driven under
 * reduced motion: they snap instantly (HandbagCanvas docs), so
 * each moment is a static framed shot, never an animation.
 */

function StoryMoment({ moment, index, sceneOk, callScene }) {
  const stageRef = useRef(null)
  const tiltRef = useRef(null)
  const align = index === 0 ? 'feature' : index % 2 === 1 ? 'left' : 'right'

  /* Scrolling a moment into view drives the live camera to its
     macro preset — the same scroll-free pattern as the collection
     editorial's onSelect, but through the scene API instead of
     selection state (in studio mode the hero bag is re-centred
     regardless of selection). setPreset auto-enters studio mode
     on first call; later calls just re-tween the camera. */
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.45) callScene('setPreset', moment.preset)
      },
      { threshold: [0, 0.45, 0.6] },
    )
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment.id])

  /* Cursor parallax + hover on the stage frame — same pattern as
     Collection.jsx (C3): the stage is pointer-events-none, so the
     listeners live on the ARTICLE (the hit-testable ancestor) but
     the geometry is always the STAGE's rect, and the hover state
     is a JS-driven `is-hover` class on the stage, so the scale +
     gold glow fire only while the pointer is actually over the
     stage window. Desktop pointer only, subtle (±7px / ±5px),
     eased by the CSS transition on the tilt layer. Skipped under
     reduced motion and on touch. */
  const onStageMove = (e) => {
    if (REDUCED || !tiltRef.current || !stageRef.current) return
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) return
    const r = stageRef.current.getBoundingClientRect()
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    if (!inside) {
      stageRef.current.classList.remove('is-hover')
      tiltRef.current.style.transform = 'translate3d(0, 0, 0)'
      return
    }
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    stageRef.current.classList.add('is-hover')
    tiltRef.current.style.transform = `translate3d(${(x * 14).toFixed(1)}px, ${(y * 10).toFixed(1)}px, 0)`
  }
  const onStageLeave = () => {
    if (stageRef.current) stageRef.current.classList.remove('is-hover')
    if (tiltRef.current) tiltRef.current.style.transform = 'translate3d(0, 0, 0)'
  }

  const chip = sceneOk
    ? `Nº ${moment.num} — Live 3D render`
    : `Nº ${moment.num} — Static frame · 3D unavailable`
  const hint = sceneOk
    ? 'Scroll — the camera follows the detail'
    : '3D unavailable on this device — the frame is static'

  return (
    <article
      id={`story-${moment.id}`}
      className="story-moment"
      aria-label={`ZUNIA detail ${moment.num} — ${moment.title}`}
      onPointerMove={onStageMove}
      onPointerLeave={onStageLeave}
    >
      {/* Live-render stage — transparent window onto the fixed film
          canvas. pointer-events-none: nothing here intercepts
          input; the canvas keeps receiving drag/wheel wherever it
          did before (in studio mode the user can orbit the macro).
          Hover/parallax are driven from the article above. */}
      <div
        ref={stageRef}
        className="story-stage pointer-events-none"
        role="img"
        aria-label={`Live 3D render — macro view of the bag's ${moment.view}`}
      >
        <div ref={tiltRef} className="story-stage-tilt">
          <div className="story-stage-frame">
            <div className="story-stage-frame-inner">
              <div className="story-stage-glow" aria-hidden="true" />
              <p className="story-stage-chip">{chip}</p>
              <p className="story-stage-hint">{hint}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Ivory caption panel — title only. The titles are labels
          naming what the camera shows, not brand prose (see
          brand.js copy budget). */}
      <div className={`story-panel-card story-reveal align-${align}`}>
        <div className="story-panel-inner">
          <p className="story-kicker">
            Nº {moment.num} <span aria-hidden="true">—</span> The Detail
          </p>
          <p className="story-num" aria-hidden="true">
            {moment.num}
          </p>
          <h3 className="story-name">{moment.title}</h3>
          <p className="story-chip-line" aria-hidden="true">
            {moment.chip}
          </p>
        </div>
      </div>
    </article>
  )
}

export function Storytelling({ sceneRef }) {
  const sectionRef = useRef(null)
  const textureRef = useRef(null)
  const [sceneOk, setSceneOk] = useState(false)

  const getScene = useCallback(() => {
    if (typeof window === 'undefined') return null
    return sceneRef?.current || window.__zuniaScene || null
  }, [sceneRef])

  /* One call site for every scene call. Returns true only when a
     real scene method ran; anything else is a silent no-op — the
     stages keep their framed static look and the chips say so
     (sceneOk stays false). Never throws into the render path. */
  const callScene = useCallback(
    (method, ...args) => {
      const api = getScene()
      if (api && typeof api[method] === 'function') {
        try {
          api[method](...args)
        } catch (err) {
          console.warn(`[ZUNIA story] ${method} threw:`, err)
          return false
        }
        return true
      }
      return false
    },
    [getScene],
  )

  /* Mount probe: the canvas chunk loads lazily, so the API may not
     exist on first paint. Poll briefly; the moment it appears the
     chips read "Live 3D render". If it never appears (~10 s), the
     chips keep reading "Static frame · 3D unavailable" and no
     preset is ever called. */
  useEffect(() => {
    let tries = 0
    const id = window.setInterval(() => {
      tries += 1
      if (getScene()) {
        window.clearInterval(id)
        setSceneOk(true)
        return
      }
      if (tries >= 20) window.clearInterval(id)
    }, 500)
    return () => window.clearInterval(id)
  }, [getScene])

  /* Section mode: while any of the section is on screen, hide the
     hero-viewport overlay layers (dataset.storytelling — same
     mechanism as the collection's dataset.editorial, one rule in
     index.css). When the whole section leaves view, exit studio
     mode so the film trio is back for the collection above. On
     first paint the section is off-screen, so the first call is
     the no-op film exit while already in film mode. */
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.05) {
          document.documentElement.dataset.storytelling = 'in-view'
        } else if (entry.intersectionRatio === 0) {
          delete document.documentElement.dataset.storytelling
          callScene('setStudioMode', 'film')
        }
      },
      { threshold: [0, 0.05] },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      delete document.documentElement.dataset.storytelling
    }
  }, [callScene])

  /* Scroll reveals + slow drift — same motion language as the
     collection editorial. Content is visible by default; GSAP
     only hides it when it is about to reveal it. Reduced motion:
     no reveal animation at all, everything lands final. */
  useEffect(() => {
    if (REDUCED) return undefined
    const ctx = gsap.context(() => {
      /* Masthead title — masked line reveal (clip-path), matching the
         collection masthead: the title wipes in, the standfirst and
         supporting lines use the standard reveal. The masthead sheet
         is excluded from the generic tween so the two never fight. */
      gsap.from('.story-masthead-title', {
        clipPath: 'inset(0 0 100% 0)',
        y: 24,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.story-masthead', start: 'top 88%', toggleActions: 'play none none none' },
      })
      gsap.utils.toArray('.story-reveal:not(.story-masthead)').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
        })
      })
      gsap.utils.toArray('.story-stage-frame').forEach((el) => {
        gsap.from(el, {
          clipPath: 'inset(0 0 100% 0)',
          scale: 1.06,
          duration: 1.3,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
        })
      })
      /* Slow drift: each frame eases a few percent against the
         scroll while it passes through — the stage, not the bag,
         does the drifting, so the live camera is never fought. */
      gsap.utils.toArray('.story-stage').forEach((stage) => {
        const frame = stage.querySelector('.story-stage-frame')
        if (!frame) return
        gsap.fromTo(
          frame,
          { yPercent: 3 },
          {
            yPercent: -3,
            ease: 'none',
            scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })
      ScrollTrigger.refresh()
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  /* Material study — draw the real procedural grain + stitch strip
     into the 2D canvas once on mount. The grain tile is colourised
     with multiply in the champagne leather tone, the way the 3D
     material colourises the same map — the panel is a study of
     the texture, labelled as procedural, never a photograph.
     DYNAMIC import (2026-11-30 integrator): textures.js imports
     three — a static import here would drag all of three into the
     main bundle and defeat the lazy HandbagCanvas chunk (measured:
     index 392 kB → 787 kB). The study draws once, async is fine. */
  useEffect(() => {
    const canvas = textureRef.current
    if (!canvas) return undefined
    let cancelled = false
    import('../three/textures.js')
      .then(({ makeLeatherGrainTexture, makeStitchTexture }) => {
        if (cancelled) return
        const ctx2d = canvas.getContext('2d')
        if (!ctx2d) return
        const W = canvas.width
        const H = canvas.height
        const grain = makeLeatherGrainTexture(512)
        const stitch = makeStitchTexture('#8a6d3b')
        const img = grain.image
        const scale = Math.max(W / 512, H / 512)
        const dw = 512 * scale
        const dh = 512 * scale
        ctx2d.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
        ctx2d.globalCompositeOperation = 'multiply'
        ctx2d.fillStyle = '#cbb27a'
        ctx2d.fillRect(0, 0, W, H)
        ctx2d.globalCompositeOperation = 'source-over'
        const bandY = Math.round(H * 0.62)
        for (let x = 0; x < W; x += 256) {
          ctx2d.drawImage(stitch.image, x, bandY, 256, 32)
        }
        grain.dispose()
        stitch.dispose()
      })
      .catch((err) => console.warn('[ZUNIA story] material study failed:', err))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section
      id="storytelling"
      ref={sectionRef}
      className="story-section relative z-10"
      aria-label="ZUNIA — heritage and craft"
    >
      {/* Masthead — ivory, full-bleed. The two locked lines + the
          one neutral line (brand.js). Nothing else is claimed. */}
      <div className="story-masthead story-reveal">
        <p className="story-kicker">Heritage &amp; Craft</p>
        <h2 className="story-masthead-title">{BRAND.headline}</h2>
        <p className="story-masthead-standfirst">{BRAND.supporting}</p>
        <p className="story-masthead-line">{BRAND.line}</p>
        <p className="story-masthead-rule" aria-hidden="true" />
      </div>

      {STORY_MOMENTS.map((moment, i) => (
        <StoryMoment
          key={moment.id}
          moment={moment}
          index={i}
          sceneOk={sceneOk}
          callScene={callScene}
        />
      ))}

      {/* Material study — the procedural grain + stitch, drawn from
          the same generator the 3D leather wears. Labelled as
          procedural; the canvas is the texture, not a photo. */}
      <div className="story-texture story-reveal">
        <div className="story-texture-inner">
          <div className="story-texture-frame">
            <canvas
              ref={textureRef}
              className="story-texture-canvas"
              width={880}
              height={520}
              role="img"
              aria-label="Procedural leather grain with a bronze stitch line — the texture generator the 3D leather uses"
            />
            <div className="story-texture-vignette" aria-hidden="true" />
          </div>
          <div className="story-texture-copy">
            <p className="story-kicker">Material study</p>
            <p className="story-texture-note">
              The grain, drawn by the same procedural generator as the 3D leather — a texture
              study, not a photograph.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
