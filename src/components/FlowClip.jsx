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
 *   mask        CSS mask-image for the wrapper — hero only: a
 *               feathered elliptical hole over the centre where the
 *               3D bag sits, so the video's own photographic tote
 *               never shows (double-bag ghost) while the arches,
 *               gold light and dust at the edges stay visible.
 *   filter      CSS filter for the <video> itself — texture only:
 *               lifts the sweep band out of the dark leather.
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
  mask,
  filter,
  label = 'ZUNIA film clip',
}) {
  const innerVideoRef = useRef(null)
  const video = videoRef || innerVideoRef

  // Scrub mode: hybrid scroll-scrub + idle play.
  //
  // BUG FIX (30 Nov): the old code compared the scrub value against
  // the PREVIOUS FRAME's value (threshold 0.004). Under
  // ScrollTrigger scrub:1 the progress is damped, so a smooth scroll
  // moves the scrub value only ~0.003/frame — under the threshold —
  // and the seek NEVER fired during scrolling; the video just played
  // forward at normal speed and a small scroll showed no jump at all.
  // Now the scrub value is compared against the LAST APPLIED one, so
  // small per-frame deltas ACCUMULATE until the playhead is >0.12s
  // off target, then a seek fires. A 0.25-page scroll (≈1.4s of
  // clip) now produces several visible jumps.
  useEffect(() => {
    if (mode !== 'scrub' || !scrubRef) return undefined
    let raf = 0
    let alive = true
    let lastScrub = scrubRef.current ?? 0
    let lastScrubAt = 0
    let lastSeekAt = 0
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
        } else if (v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) {
          const target = Math.min(0.999, Math.max(0, s)) * (v.duration - 0.05)
          const drift = Math.abs(v.currentTime - target)
          // Seek at most ~12x/sec: a seek storm (one per rAF frame
          // while the target moves) makes headless decoders — and
          // some real ones — drop/coalesce seeks and land wrong.
          if (Math.abs(s - lastScrub) > 0.0015 && drift > 0.12 && now - lastSeekAt > 80) {
            // Scroll is driving: pause and seek to the scrub position.
            lastScrub = s
            lastScrubAt = now
            lastSeekAt = now
            if (!v.paused) v.pause()
            try {
              v.currentTime = target
            } catch {
              /* seek while loading — next frame retries */
            }
          } else if (now - lastScrubAt > 500 && v.paused) {
            // Idle inside the scene: play forward so the panel moves.
            v.play().catch(() => {})
          }
        } else if (now - lastScrubAt > 500 && v.paused) {
          // Metadata not in yet: idle play once it can.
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
      style={{
        ...(blend ? { mixBlendMode: blend } : {}),
        ...(mask ? { maskImage: mask, WebkitMaskImage: mask } : {}),
      }}
    >
      <video
        ref={video}
        src={src}
        className="h-full w-full object-cover"
        style={filter ? { filter } : undefined}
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
