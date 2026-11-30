import { useEffect, useRef } from 'react'

/**
 * FlowClip — one Google Flow video layer inside the scroll film.
 *
 * Two modes:
 *  - loop: ambient loop (hero / texture). Plays muted on loop while
 *    its wrapper is visible; paused when the scene leaves.
 *  - scrub: scroll-scrubbed (craft). `scrubRef.current` is 0..1 inside
 *    its scene window (written by the master ScrollTrigger in
 *    Hero.jsx); a rAF loop maps it to video.currentTime. The video
 *    never plays on its own — scroll drives it, Apple AirPods style.
 *
 * Props:
 *   src         '/video/<file>' (public/ — served as-is by Vite)
 *   mode        'loop' | 'scrub'
 *   preload     'auto' (hero loop only) | 'none' (everything else)
 *   wrapperRef  ref for the wrapper div (Hero drives its opacity)
 *   scrubRef    ref { current: 0..1 } — scrub mode only
 *   videoRef    ref to the <video> (Hero drives play/pause)
 *   className   positioning for the wrapper (Hero decides the frame)
 *   blend       CSS mix-blend-mode for ambient layers ('screen')
 *   label       aria-label
 *
 * The component renders nothing if `src` is falsy — the caller
 * (Hero) only mounts it when the manifest says the clip is available,
 * so a missing clip never produces a 404 or a broken layer.
 */
export default function FlowClip({
  src,
  mode = 'loop',
  preload = 'none',
  wrapperRef,
  scrubRef,
  videoRef,
  className = '',
  blend,
  label = 'ZUNIA film clip',
}) {
  const innerVideoRef = useRef(null)
  const video = videoRef || innerVideoRef
  const loadedRef = useRef(false)

  // Scrub mode: map scroll progress to currentTime. Loads the video
  // lazily on first scrub (preload="none" until then), then seeks.
  useEffect(() => {
    if (mode !== 'scrub' || !scrubRef) return undefined
    let raf = 0
    let alive = true
    const tick = () => {
      if (!alive) return
      const v = video.current
      if (v) {
        if (!loadedRef.current) {
          loadedRef.current = true
          try {
            v.load()
          } catch {
            /* video not ready — a later frame retries via currentTime */
          }
        }
        if (v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) {
          const target = Math.min(0.999, Math.max(0, scrubRef.current ?? 0)) * (v.duration - 0.05)
          if (Math.abs(v.currentTime - target) > 0.05) {
            try {
              v.currentTime = target
            } catch {
              /* seek while loading — next frame retries */
            }
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
    }
  }, [mode, scrubRef, video])

  if (!src) return null

  return (
    <div
      ref={wrapperRef}
      className={`pointer-events-none absolute z-[3] opacity-0 ${className}`}
      style={blend ? { mixBlendMode: blend } : undefined}
      aria-hidden="true"
    >
      <video
        ref={video}
        src={src}
        className="h-full w-full object-cover"
        muted
        loop={mode === 'loop'}
        playsInline
        preload={preload}
        aria-label={label}
      />
    </div>
  )
}
