import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import ScrollHint from './ScrollHint.jsx'
import Collection from './Collection.jsx'
import FlowClip from './FlowClip.jsx'
import { FLOW_CLIPS } from '../data/flowClips.js'

gsap.registerPlugin(ScrollTrigger)

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const clamp01 = (v) => Math.min(1, Math.max(0, v))
/* Smoothstep between two progress points — the text crossfade easing. */
const smooth = (t, a, b) => {
  const x = clamp01((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
/* A scene caption's visibility: fades in over [a,b], out over [c,d]. */
const windowVis = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d))

/* Scene captions — minimal, original, ZUNIA voice. One line per
 * scene. VIDEO-ONLY FILM (2026-12-01, Faizan's direction): the 3D
 * scroll-film bag is gone — the film is the Flow videos. The hero
 * loop carries Scenes 1–3 (the tote in the arched hall), the
 * texture loop is Scene 4's own full video moment, Scene 5 is the
 * lead-in to the pinned CraftPanel after the film. Windows touch
 * (Detail out ends 0.51, Room in starts 0.50) so there is no dead
 * gap where every caption reads 0 — the old 0.50/0.51 gap plus the
 * black 3D canvas is what produced the near-black blank frame on
 * reload while scrolled deep. */
const SCENES = [
  { id: 's2', eyebrow: 'The Turn', line: 'Light finds the gold.', a: 0.17, b: 0.2, c: 0.31, d: 0.34 },
  { id: 's3', eyebrow: 'The Detail', line: 'Every stitch, considered.', a: 0.33, b: 0.36, c: 0.48, d: 0.51 },
  { id: 's4', eyebrow: 'The Room', line: 'A room made of gold light.', a: 0.5, b: 0.53, c: 0.64, d: 0.67 },
  { id: 's5', eyebrow: 'The Craft', line: 'Made to be opened.', a: 0.66, b: 0.69, c: 0.8, d: 0.83 },
]

export default function Hero({ progressRef, lenisRef, introReady, selectedBag, onSelectBag }) {
  const trackRef = useRef(null)
  const headlineRef = useRef(null)
  const wordRefs = useRef([])
  const subRef = useRef(null)
  const ctaRef = useRef(null)
  const taglineRef = useRef(null)
  const topbarRef = useRef(null)
  const hintRef = useRef(null)
  const progressBarRef = useRef(null)
  const sceneRefs = useRef([])
  const collectionRef = useRef(null)
  const introTl = useRef(null)
  // Google Flow layers — only mounted when the manifest says the clip
  // is available (see src/data/flowClips.js). Wrappers get their
  // opacity from the master trigger; videos get play/pause + scrub.
  const heroLoopWrapRef = useRef(null)
  const heroLoopVideoRef = useRef(null)
  const textureWrapRef = useRef(null)
  const textureVideoRef = useRef(null)
  // NOTE (round 3): the craft macro no longer lives in the film —
  // it is a dedicated pinned section (CraftPanel.jsx, right after
  // the film). The in-film panel was a passing instant in a moving
  // film, not a scrubbable panel, and a 0.25-page scroll showed no
  // frame jump. The film keeps its S5 caption as the lead-in.

  /* Master scroll director — the ONE ScrollTrigger that owns progress
     for the whole 6-scene film. scrub: 1, ease 'none': progress is a
     pure function of scroll, damped by the scrub lag, never snapped.
     onUpdate writes progressRef (the studio canvas rig still reads
     it in film mode — editorial stages show the film-end trio) and
     crossfades the video layers + text as the film moves. Hero copy
     leaves early (the film is 900vh now, not 400vh); each scene
     caption gets its own fade window; the collection panel fades in
     at the end and only then takes pointer events. Opacity fades run
     under prefers-reduced-motion too (fades only); the headline's
     y-drift does not. */
  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    const ctx = gsap.context(() => {
      const setHeadlineOpacity = gsap.quickSetter(headlineRef.current, 'opacity')
      const setHeadlineY = gsap.quickSetter(headlineRef.current, 'yPercent')
      const setSubOpacity = gsap.quickSetter(subRef.current, 'opacity')
      const setCtaOpacity = gsap.quickSetter(ctaRef.current, 'opacity')
      const setTaglineOpacity = gsap.quickSetter(taglineRef.current, 'opacity')
      const setHintOpacity = gsap.quickSetter(hintRef.current, 'opacity')
      const setBarScale = gsap.quickSetter(progressBarRef.current, 'scaleX')
      const setSceneOpacity = sceneRefs.current.map((el) => gsap.quickSetter(el, 'opacity'))
      const setPanelOpacity = gsap.quickSetter(collectionRef.current, 'opacity')
      const setHeroLoopOpacity = heroLoopWrapRef.current
        ? gsap.quickSetter(heroLoopWrapRef.current, 'opacity')
        : null
      const setTextureOpacity = textureWrapRef.current
        ? gsap.quickSetter(textureWrapRef.current, 'opacity')
        : null
      // Scroll pan for the texture wrapper: the video inside is
      // overscanned 1.3x (FlowClip videoScale), so ±8% of viewport
      // width pans inside the overscan with no uncovered edge.
      const setTextureX = textureWrapRef.current
        ? gsap.quickSetter(textureWrapRef.current, 'xPercent')
        : null
      // Play/pause helper: loops only run while their scene is on.
      const setPlaying = (video, on) => {
        if (!video) return
        if (on && video.paused) video.play().catch(() => {})
        if (!on && !video.paused) video.pause()
      }

      // applyFilm(t) — the whole film state for one progress value:
      // video-layer opacities + play/pause + scrub position + text.
      // Used by onUpdate AND called once at mount with the trigger's
      // current progress: onUpdate only fires on scroll, so without
      // this the Flow wrappers sit at their opacity-0 class until
      // the first wheel and the hero video is invisible at load —
      // and a reload while scrolled deep would show the wrong
      // layer. With the video-only film this also guarantees no
      // blank frame at any scroll position (see the hero/texture
      // crossfade above).
      const applyFilm = (t) => {
        progressRef.current = t
        setBarScale(t)
        // Google Flow layers — VIDEO-ONLY FILM (2026-12-01): the
        // film IS the videos now. No 3D canvas lives in this
        // viewport any more (it moved to App's .studio-canvas-layer,
        // visible only in studio / editorial / storytelling modes),
        // so there is no double bag to hide — the hero clip's
        // photographic tote is the ONLY bag in the hero, full-bleed
        // at opacity 1, no screen blend, no centre mask.
        // Hero loop: full-bleed for Scenes 1–3 and again for the
        // Scene 5 lead-in + S6; it dips out ONLY for the Room
        // window (0.47→0.53 out, 0.64→0.70 back in) while the
        // texture loop crossfades in. At every t at least one
        // layer is visible — no blank frame on reload at any scroll
        // position (the old black frame was the unpainted 3D canvas
        // + all captions 0 + both videos faded out).
        if (setHeroLoopOpacity) {
          const heroVis = 1 - windowVis(t, 0.47, 0.53, 0.64, 0.7)
          setHeroLoopOpacity(heroVis)
          setPlaying(heroLoopVideoRef.current, heroVis > 0.02)
        }
        // Texture light-sweep: Scene 4 ("The Room") ONLY, as its
        // own full video moment — full opacity, no blend. The
        // clip's band already travels left→right; the FlowClip
        // drift rAF pans the video across its 8s loop; and this
        // scroll pan moves the overscanned wrapper −8% → +8%
        // across the Room window. Contrast filter lifts the band
        // out of the dark leather.
        if (setTextureOpacity) {
          const vis = windowVis(t, 0.5, 0.53, 0.64, 0.67)
          setTextureOpacity(vis)
          setPlaying(textureVideoRef.current, vis > 0.02)
          const u = clamp01((t - 0.5) / 0.17)
          if (setTextureX) setTextureX(-8 + 16 * u)
        }
          // Hero copy — retimed for the 900vh film: gone by Scene 2.
          // The headline fades to ZERO by t=0.16 — the hero-era 15%
          // ghost read as a watermark over the collection panel, and
          // a slower fade (to 0 by 0.30) left it overlapping the
          // Scene 2 caption instead. Sub/CTA/tagline leave on the
          // same beat (0.09→0.15), so the handoff to "Light finds
          // the gold." is clean.
          setHeadlineOpacity(1 - smooth(t, 0.1, 0.16))
          if (!REDUCED) setHeadlineY(-8 * smooth(t, 0.1, 0.2))
          setSubOpacity(1 - smooth(t, 0.09, 0.15))
          setCtaOpacity(1 - smooth(t, 0.09, 0.15))
          setTaglineOpacity(1 - smooth(t, 0.09, 0.15))
          setHintOpacity(1 - smooth(t, 0, 0.03))
          // Scene captions, one window each.
          SCENES.forEach((s, i) => {
            setSceneOpacity[i](windowVis(t, s.a, s.b, s.c, s.d))
          })
          // Collection panel: fades in at the end of the film and
          // only becomes clickable once it is actually visible.
          setPanelOpacity(smooth(t, 0.84, 0.88))
          const panel = collectionRef.current
          if (panel) panel.style.pointerEvents = t > 0.85 ? 'auto' : 'none'
        }
      const st = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1,
        ease: 'none',
        onUpdate: (self) => applyFilm(self.progress),
      })
      ScrollTrigger.refresh()
      // Init: apply the film state for the current scroll position
      // right now (see applyFilm — onUpdate alone does not run
      // before the first scroll) and start the hero loop.
      applyFilm(st.progress)
      setPlaying(heroLoopVideoRef.current, true)
    }, track)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Load reveals — hidden states on mount, then a single orchestrated
     intro once the preloader hands off. Word-mask reveal on the
     headline (clip-path via overflow-hidden masks + blur-to-sharp),
     then subtitle, CTA and tagline stagger up. */
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (!introReady) {
        gsap.set(wordRefs.current, { yPercent: 115, filter: 'blur(6px)' })
        gsap.set([subRef.current, ctaRef.current, taglineRef.current], { opacity: 0, y: 24 })
        gsap.set(topbarRef.current, { opacity: 0, y: -12 })
        gsap.set(hintRef.current, { opacity: 0 })
        return
      }
      if (REDUCED) {
        // Fades only — everything lands in its final state at once.
        gsap.set(wordRefs.current, { yPercent: 0, filter: 'blur(0px)' })
        gsap.set([subRef.current, ctaRef.current, taglineRef.current, topbarRef.current, hintRef.current], { opacity: 1, y: 0 })
        return
      }
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      introTl.current = tl
      tl.to(topbarRef.current, { opacity: 1, y: 0, duration: 0.7 }, 0)
        .to(
          wordRefs.current,
          { yPercent: 0, filter: 'blur(0px)', duration: 1.1, stagger: 0.12, ease: 'power4.out' },
          0.05,
        )
        .to(subRef.current, { opacity: 1, y: 0, duration: 0.8 }, 0.55)
        .to(ctaRef.current, { opacity: 1, y: 0, duration: 0.8 }, 0.7)
        .to(taglineRef.current, { opacity: 1, y: 0, duration: 0.8 }, 0.85)
        .to(hintRef.current, { opacity: 1, duration: 0.9 }, 1.05)
    }, trackRef)
    return () => ctx.revert()
  }, [introReady])

  /* CTA — never a dead link, never a 404: it scrolls into Scene 2
     (progress ~0.17), where the film continues. A pulse on press. */
  const scrollToScene2 = () => {
    const track = trackRef.current
    if (!track) return
    const target = track.offsetTop + 0.17 * (track.offsetHeight - window.innerHeight)
    const lenis = lenisRef?.current
    if (lenis) lenis.scrollTo(target, { duration: 1.8 })
    else window.scrollTo({ top: target, behavior: REDUCED ? 'auto' : 'smooth' })
    if (!REDUCED) {
      gsap.fromTo(
        ctaRef.current,
        { scale: 1 },
        { scale: 1.04, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.inOut', overwrite: true },
      )
    }
  }

  return (
    <section ref={trackRef} className="relative h-[900vh]" aria-label="ZUNIA film — scroll through the collection">
      <div className="hero-viewport sticky top-0 overflow-hidden">
        {/* Google Flow layers — the film IS these videos now
            (video-only film, 2026-12-01). The 3D canvas is OUT of
            the film entirely: it lives in App's .studio-canvas-layer
            (fixed, visible only in studio / editorial / storytelling
            modes) so the Studio viewer, the collection stages and
            the storytelling stages keep their live 3D render — but
            the scroll film shows no 3D bag at all, so the double
            bag is gone at the root. The hero clip's photographic
            tote is the only bag in the hero. */}

        {FLOW_CLIPS.heroLoop.available && (
          <FlowClip
            src={`/video/${FLOW_CLIPS.heroLoop.file}`}
            mode="loop"
            preload="auto"
            wrapperRef={heroLoopWrapRef}
            videoRef={heroLoopVideoRef}
            className="inset-0"
            label="Ambient gold light drifting over the ZUNIA hero"
          />
        )}
        {FLOW_CLIPS.textureLoop.available && (
          <FlowClip
            src={`/video/${FLOW_CLIPS.textureLoop.file}`}
            mode="loop"
            preload="auto"
            wrapperRef={textureWrapRef}
            videoRef={textureVideoRef}
            className="inset-0"
            filter="contrast(1.3) brightness(1.12) saturate(1.15)"
            videoScale={1.3}
            drift={{ from: -6, to: 6 }}
            label="Warm light sweeping across dark leather"
          />
        )}
        {/* Craft macro: NOT here any more — CraftPanel.jsx (pinned
            section after the film). The in-film panel was a passing
            instant in a moving film, not a scrubbable panel. */}

        {/* Film grain + vignette — atmosphere only, never over the text. */}
        <div className="grain pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />
        <div className="vignette pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

        {/* Soft scrim behind the text only — never a black box. */}
        <div className="scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[62%]" aria-hidden="true" />

        {/* Gold progress hairline — 0..1 of the whole film. */}
        <div
          ref={progressBarRef}
          className="pointer-events-none absolute left-0 top-0 z-30 h-px w-full origin-left scale-x-0 bg-gold"
          aria-hidden="true"
        />

        {/* Top scrim — dark gradient behind the top bar so the pale-gold
            ZUNIA wordmark stays legible over the bright gold arches at
            every scroll position. Pointer-events-none, below the header. */}
        <div className="scrim-top pointer-events-none absolute inset-x-0 top-0 z-[15] h-[140px]" aria-hidden="true" />

        {/* Top bar — wordmark left; plain text right, no link.
            pointer-events-none: it is text only and must never
            swallow drag/wheel meant for the canvas (D1). */}
        <header ref={topbarRef} className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-baseline justify-between px-6 pt-6 md:px-12 md:pt-8">
          <p className="font-wordmark text-xl tracking-[0.5em] text-gold-light md:text-2xl">ZUNIA</p>
          <p className="font-body text-[0.65rem] font-light tracking-[0.28em] text-ivory/60 md:text-xs">
            Collection — Coming soon
          </p>
        </header>

        {/* Scene captions — one line per scene, top-left under the bar.
            Opacity is driven by the master ScrollTrigger; the blocks
            themselves never take pointer events. */}
        {SCENES.map((s, i) => (
          <div
            key={s.id}
            ref={(el) => { sceneRefs.current[i] = el }}
            className="pointer-events-none absolute left-6 top-24 z-10 opacity-0 md:left-12 md:top-28"
            aria-hidden="true"
          >
            <p className="font-body text-[0.65rem] font-light tracking-[0.35em] text-gold-light/80 md:text-xs">
              {s.eyebrow.toUpperCase()}
            </p>
            <p className="mt-2 max-w-md font-display text-3xl font-light leading-tight text-ivory md:text-5xl">
              {s.line}
            </p>
          </div>
        ))}

        {/* Hero copy — exact wording, locked. The container is
            pointer-events-none (D1): it covers the lower bag area
            and at opacity 0 (after t=0.16) it stayed hit-testable.
            Only the CTA button re-enables pointer events. The
            `hero-copy` class is the D2 studio-mode fade target:
            it fades out with the S6 panel when studio engages. */}
        <div className="hero-copy pointer-events-none absolute inset-x-0 bottom-0 z-10 px-6 pb-20 md:px-12 md:pb-24">
          <div className="max-w-3xl">
            <h1
              ref={headlineRef}
              className="font-display text-[clamp(3.4rem,11vw,8.5rem)] font-light leading-[0.95] tracking-[0.01em] text-ivory"
            >
              <span className="block overflow-hidden pb-[0.08em]">
                <span
                  ref={(el) => { wordRefs.current[0] = el }}
                  className="inline-block will-change-transform"
                >
                  Beyond
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.08em]">
                <span
                  ref={(el) => { wordRefs.current[1] = el }}
                  className="inline-block will-change-transform"
                >
                  Elegance.
                </span>
              </span>
            </h1>
            <p ref={subRef} className="mt-5 max-w-md font-body text-lg font-light leading-relaxed text-ivory/80 md:text-xl">
              A timeless expression of modern luxury.
            </p>
            <div ref={ctaRef} className="mt-8">
              <button
                type="button"
                onClick={scrollToScene2}
                data-magnetic
                className="pointer-events-auto inline-flex w-full items-center justify-center border border-gold/80 px-8 py-4 font-body text-[0.7rem] font-medium uppercase tracking-[0.35em] text-ivory transition-colors duration-300 hover:bg-gold/10 hover:text-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:w-auto"
              >
                Explore the Collection
              </button>
            </div>
            <p ref={taglineRef} className="mt-6 font-display text-lg italic text-ivory/55">
              Carried in gold light.
            </p>
          </div>
        </div>

        {/* Scene 6 — the collection. Faded in by the master trigger. */}
        <Collection selected={selectedBag} onSelect={onSelectBag} panelRef={collectionRef} />

        {/* Scroll indicator — bottom right, clear of the copy.
            Non-interactive: pointer-events-none (D1). */}
        <div ref={hintRef} className="pointer-events-none absolute bottom-20 right-6 z-10 hidden md:bottom-24 md:right-12 sm:block">
          <ScrollHint />
        </div>
      </div>
    </section>
  )
}
