import { useEffect, useRef } from 'react'
import gsap from 'gsap'

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Small, elegant load veil. Total ~0.7s: wordmark rises in, the gold
   rule draws across, the veil lifts. Then it unmounts and the hero
   intro plays. A hard timeout guarantees the page is never stuck
   behind the preloader if GSAP fails for any reason. */
export default function Preloader({ onDone }) {
  const rootRef = useRef(null)
  const wordRef = useRef(null)
  const ruleRef = useRef(null)
  const tagRef = useRef(null)
  const doneRef = useRef(false)

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return
      doneRef.current = true
      onDone()
    }
    const fallback = window.setTimeout(finish, 1200)
    const ctx = gsap.context(() => {
      if (REDUCED) {
        gsap.set([wordRef.current, ruleRef.current, tagRef.current], { opacity: 1 })
        window.setTimeout(finish, 250)
        return
      }
      const tl = gsap.timeline({ onComplete: finish, defaults: { ease: 'power3.out' } })
      tl.fromTo(wordRef.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35 }, 0)
        .fromTo(ruleRef.current, { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: 'power2.inOut' }, 0.1)
        .fromTo(tagRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.25)
        .to(rootRef.current, { autoAlpha: 0, duration: 0.25, ease: 'power2.inOut' }, 0.45)
    }, rootRef)
    return () => {
      window.clearTimeout(fallback)
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-soft-black"
      role="status"
      aria-label="Loading ZUNIA"
    >
      <p ref={wordRef} className="font-wordmark text-4xl tracking-[0.55em] text-gold-light opacity-0 md:text-5xl">
        ZUNIA
      </p>
      <div ref={ruleRef} className="mt-6 h-px w-24 origin-center scale-x-0 bg-gold/70" aria-hidden="true" />
      <p ref={tagRef} className="mt-5 font-display text-base italic text-ivory/50 opacity-0">
        Carried in gold light.
      </p>
    </div>
  )
}
