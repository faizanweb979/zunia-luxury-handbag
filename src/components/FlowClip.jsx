import { useEffect, useRef } from 'react'

/**
 * FlowClip — one Google Flow video layer inside the scroll film.
 *
 * Two modes:
 *  - loop: ambient loop (hero / texture). Autoplays muted on loop
 *    while its scene is on; Hero drives play/pause + wrapper
 *    opacity. The video is a REAL <video> in the DOM and in the
 *    accessibility tree — never aria-hidden, never a poster-only
 *    or canvas-only stand-in.
 *  - scrub: scroll-scrubbed macro plate (craft). HYBRID — while the
 *    user is scrolling, the scroll position drives currentTime
 *    (Apple AirPods style); when the user sits idle inside the
 *    scene for >500ms, the video PLAYS forward on its own, so the
 *    panel visibly moves without scrolling. A scrub-only video is
 *    frozen when idle and reads as a still — that is what this
 *    fixes. `visibleRef` (written by Hero) tells the loop whether
 *    its scene window is on; off-scene the video stays paused.
 *
 * Props:
 *   src         '/video/<file>' (public/ — served as-is by Vite)
 *   mode        'loop' | 'scrub'
 *   preload     'auto' — the clips are small (<2MB); 'none' left
 *               the texture/craft layers unloaded until play() was
 *               called and the scrub seek gated on readyState that
 *               might never arrive.
 *   wrapperRef  ref for the wrapper div (Hero drives its opacity)
 *   scrubRef    ref { current: 0..1 } — scrub mode only
 *   visibleRef  ref { current: boolean } — scrub mode only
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
  preload = 'auto',
  wrapperRef,
  scrubRef,
  visibleRef,
  videoRef,
  className = '',
  blend,
  label = 'ZUNIA film clip',
}) {
  const innerVideoRef = useRef(null)
  const video = videoRef || innerVideoRef

  // Scrub mode: hybrid scroll-scrub + idle play.
  useEffect(() => {
    if (mode !== 'scrub' || !scrubRef) return undefined
    let raf = 0
    let alive = true
    let lastScrub = scrubRef.current ?? 0
    let lastScrubAt = 0
    const tick = () => {
      if (!alive) return
      const v = video.current
      if (v) {
        const now = performance.now()
        const s = scrubRef.current ?? 0
        const visible = visibleRef ? visibleRef.current : true
        if (!visible) {
          // Off-scene: stay paused, decode nothing.
          if (!v.paused) v.pause()
        } else if (Math.abs(s - lastScrub) > 0.004) {
          // Scroll is driving: pause and seek to the scrub position.
          lastScrub = s
          lastScrubAt = now
          if (!v.paused) v.pause()
          if (v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) {
            const target = Math.min(0.999, Math.max(0, s)) * (v.duration - 0.05)
            if (Math.abs(v.currentTime - target) > 0.05) {
              try {
                v.currentTime = target
              } catch {
                /* seek while loading — next frame retries */
              }
            }
          }
        } else if (now - lastScrubAt > 500 && v.paused) {
          // Idle inside the scene: play forward so the panel moves.
          v.play().catch(() => {})
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
    }
  }, [mode, scrubRef, visibleRef, video])

  if (!src) return null

  return (
    <div
      ref={wrapperRef}
      className={`pointer-events-none absolute z-[3] opacity-0 ${className}`}
      style={blend ? { mixBlendMode: blend } : undefined}
    >
      <video
        ref={video}
        src={src}
        className="h-full w-full object-cover"
        muted
        loop
        autoPlay={mode === 'loop'}
        playsInline
        preload={preload}
        aria-label={label}
      />
    </div>
  )
}
