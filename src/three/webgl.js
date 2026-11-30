/**
 * webglSupported — synchronous capability probe.
 * Tries to create a real WebGL2 (then WebGL1) context on a throwaway
 * canvas. Exported for the DOM agent: if false, render the static
 * `.zunia-fallback` CSS-gradient hero instead of <HandbagCanvas />.
 */
export function webglSupported() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl')
    if (!gl) return false
    // A context that exists but lost immediately is unusable.
    if (typeof gl.isContextLost === 'function' && gl.isContextLost()) return false
    const lose = gl.getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
    return true
  } catch {
    return false
  }
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches
