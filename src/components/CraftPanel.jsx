import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { FLOW_CLIPS } from '../data/flowClips.js'

gsap.registerPlugin(ScrollTrigger)

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * CraftPanel — the craft macro as a DEDICATED PINNED section.
 *
 * Round 3 fix: the macro used to be a framed panel floating inside
 * the moving scroll film (Scene 5). A real-browser check proved the
 * premise false — the panel was a passing instant in a continuously
 * moving film: it drifted away on its own in 5s idle, the same
 * scroll position showed different frames, and a 0.25-page scroll
 * showed no frame jump. A panel that moves on its own cannot be
 * scrubbed. So the macro now gets its own section: 300vh tall, the
 * inner viewport pinned (sticky) while the section scrolls, the
 * video panel LARGE and fixed in place, and scroll — only scroll —
 * drives the playhead (Apple AirPods style). A 0.25-page scroll is
 * 1/8 of the section's 200vh scroll length, i.e. ~1s of the 8s clip:
 * a visible jump, every time. Idle, the panel sits still on its
 * frame — as a scrubbed panel should.
 *
 * Scrubbing is seek-only (the video never auto-plays): the rAF
 * applies the ScrollTrigger progress to currentTime, throttled to
 * ~12 seeks/sec and only when the playhead is >0.12s off target,
 * so a seek storm never coalesces wrong. The shipped MP4s were
 * re-encoded with keyframes (16 in craft-scrub, one every ~0.5s),
 * so seeks land on the target instead of snapping to 0.
 *
 * Reduced motion: no scrub — a static representative frame
 * (the medallion, ~3s in) once metadata loads.
 *
 * The panel only mounts when the manifest says the clip is
 * available (flowClips.js) — a missing clip never 404s.
 */
export default function CraftPanel() {
  const sectionRef = useRef(null)
  const videoRef = useRef(null)
  const barRef = useRef(null)
  const scrubRef = useRef(0)

  useEffect(() => {
    const section = sectionRef.current
    const video = videoRef.current
    if (!section || !video) return undefined

    if (REDUCED) {
      const setFrame = () => {
        try {
          video.currentTime = 3
        } catch {
          /* metadata not ready — leave frame 0 */
        }
      }
      if (video.readyState >= 1) setFrame()
      else video.addEventListener('loadedmetadata', setFrame, { once: true })
      return undefined
    }

    let raf = 0
    let alive = true
    let lastSeekAt = 0
    const tick = () => {
      if (!alive) return
      const v = videoRef.current
      if (v && v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) {
        const target = Math.min(0.999, Math.max(0, scrubRef.current)) * (v.duration - 0.05)
        const now = performance.now()
        if (Math.abs(v.currentTime - target) > 0.12 && now - lastSeekAt > 80) {
          lastSeekAt = now
          try {
            v.currentTime = target
          } catch {
            /* seek while loading — next frame retries */
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          scrubRef.current = self.progress
          if (barRef.current) barRef.current.style.transform = `scaleX(${self.progress})`
        },
      })
      ScrollTrigger.refresh()
    }, section)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ctx.revert()
    }
  }, [])

  if (!FLOW_CLIPS.craftScrub.available) return null

  return (
    <section
      ref={sectionRef}
      className="relative z-10 h-[300vh] bg-soft-black"
      aria-label="The Craft — scroll-scrubbed macro film"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center px-6 md:px-12">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 md:grid-cols-[1fr_1.5fr] md:gap-14">
          <div>
            <p className="font-body text-[0.65rem] font-light tracking-[0.35em] text-gold-light/80 md:text-xs">
              THE CRAFT
            </p>
            <h2 className="mt-3 font-display text-4xl font-light leading-tight text-ivory md:text-6xl">
              Made to be opened.
            </h2>
            <p className="mt-5 max-w-md font-body text-base font-light leading-relaxed text-ivory/70 md:text-lg">
              Grain, stitching and the gold clasp — the macro follows
              your scroll. Keep scrolling and the film moves with you.
            </p>
            <p className="mt-6 font-body text-[0.65rem] font-light tracking-[0.3em] text-gold-light/60">
              SCROLL — THE FILM FOLLOWS
            </p>
          </div>
          <div className="overflow-hidden rounded-sm border border-gold/30 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
            <video
              ref={videoRef}
              src={`/video/${FLOW_CLIPS.craftScrub.file}`}
              className="aspect-video h-auto w-full object-cover"
              muted
              playsInline
              preload="auto"
              aria-label="Macro film: leather grain, stitching and gold clasp — scrubbed by scrolling"
            />
          </div>
        </div>
        {/* Scrub progress hairline */}
        <div className="mx-auto mt-10 w-full max-w-7xl">
          <div className="h-px w-full bg-ivory/15">
            <div
              ref={barRef}
              className="h-px w-full origin-left scale-x-0 bg-gold"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
