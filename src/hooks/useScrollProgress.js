import { useEffect, useRef } from 'react'

/**
 * useScrollProgress — single source of truth for scroll progress.
 *
 * Returns a mutable ref `{ current: 0..1 }` that the DOM scroll
 * director (Lenis + GSAP ScrollTrigger, owned by the DOM agent)
 * writes into, and the 3D canvas reads in `useFrame` — no React
 * re-renders per scroll tick.
 *
 * Usage (DOM agent):
 *   const progressRef = useScrollProgress()
 *   // in the ScrollTrigger onUpdate: progressRef.current = self.progress
 *   <HandbagCanvas progressRef={progressRef} />
 *
 * If the DOM agent already owns its own ref, pass that ref straight
 * to <HandbagCanvas progressRef={...} /> instead — this hook is just
 * the shared factory so both sides agree on the shape.
 */
export function useScrollProgress(initial = 0) {
  const ref = useRef({ current: initial })
  return ref
}

/**
 * usePointer — same contract for mouse parallax: `{ x: -1..1, y: -1..1 }`.
 * The DOM agent may own the listener; the canvas only reads the ref.
 */
export function usePointer() {
  const ref = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const onMove = (e) => {
      ref.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  return ref
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v))
