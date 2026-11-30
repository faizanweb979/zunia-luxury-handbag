import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import Hero from './components/Hero.jsx'
import Studio from './components/Studio.jsx'
import { CollectionEditorial } from './components/Collection.jsx'
import { Storytelling } from './components/Storytelling.jsx'
import { WhatsAppOrder } from './components/WhatsAppOrder.jsx'
import { FloatingWhatsApp } from './components/FloatingWhatsApp.jsx'
import { StickyOrderBar } from './components/StickyOrderBar.jsx'
import Preloader from './components/Preloader.jsx'
import { COLLECTION } from './data/collection.js'
import { MOTION } from './motion.js'

gsap.registerPlugin(ScrollTrigger)

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  /* ONE shared progress source (see src/components/HERO-CONTRACT.md).
     progressRef.current: number 0..1 — scroll position through the hero
     track, written by the master GSAP ScrollTrigger in Hero.jsx.
     pointerRef.current: { x, y } normalised -1..1, damped toward the
     pointer. The 3D canvas reads both refs directly every frame — no
     React state, no re-renders. */
  const progressRef = useRef(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  const sceneRef = useRef(null)
  const lenisRef = useRef(null)
  const [introReady, setIntroReady] = useState(false)
  /* Scene 6 selection: React state drives the Collection panel UI;
     selectedRef is the plain value the 3D rig reads every frame
     (bringing the picked bag forward) — no re-renders per frame. */
  const [selectedBag, setSelectedBag] = useState('aurelle')
  const selectedRef = useRef('aurelle')
  /* WhatsApp order state — shared by the order CTA, the floating icon
     and the mobile sticky bar (all three read the same bag / colour /
     quantity, so the message never disagrees between entry points).
     Defaults: quantity 1, colour 'Champagne'. The colour is a display
     LABEL, never an id — buildOrderMessage and the chips both use it. */
  const [orderQty, setOrderQty] = useState(1)
  const [orderColour, setOrderColour] = useState('Champagne')
  const selectedBagObj = COLLECTION.find((b) => b.id === selectedBag) || null
  const selectBag = (id) => {
    // Dynamic whitelist: any id present in COLLECTION (three today,
    // six once the data lands) — never a hardcoded trio, so the
    // editorial preview-open works for every bag.
    if (!COLLECTION.some((b) => b.id === id)) return
    selectedRef.current = id
    setSelectedBag(id)
  }
  /* Collection → studio: picking a bag in the film's Scene 6 panel
     selects it AND opens the studio section with that bag selected
     (scrolls to #studio; the fixed film canvas stays behind it, so
     the bag never leaves the frame). The raw selectBag stays
     scroll-free for the studio's own bag buttons and for QA
     (window.__zuniaFilm.selectBag). */
  const openStudio = (id) => {
    selectBag(id)
    const el = document.getElementById('studio')
    if (!el) return
    const lenis = lenisRef.current
    if (lenis) lenis.scrollTo(el, { duration: 1.6 })
    else el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' })
  }

  /* Lenis smooth scroll, wired to the GSAP ticker (STRATEGY §1).
     Skipped entirely under prefers-reduced-motion — native scroll. */
  useEffect(() => {
    if (REDUCED) return undefined
    let lenis
    try {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true })
    } catch {
      lenis = null // Lenis failed to construct — native scroll stands in.
    }
    if (!lenis) return undefined
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  /* Damped pointer: the target follows the mouse immediately, the ref
     eases toward it (~8% per frame) so the camera never snaps.
     Mouse/pen only; touch scrolling leaves the pointer alone. */
  useEffect(() => {
    if (REDUCED) return undefined
    const target = { x: 0, y: 0 }
    let rafId = 0
    let running = true
    const onPointer = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      target.x = (e.clientX / window.innerWidth) * 2 - 1
      target.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    const tick = () => {
      if (!running) return
      const p = pointerRef.current
      p.x += (target.x - p.x) * 0.08
      p.y += (target.y - p.y) * 0.08
      rafId = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    rafId = requestAnimationFrame(tick)
    return () => {
      running = false
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [])

  /* Magnetic CTAs — subtle, desktop fine pointers only (MOTION.magneticMaxPx).
     Elements opt in with data-magnetic. The transform is a translate
     toward the pointer, reset on leave; skipped entirely under
     prefers-reduced-motion and on touch. Never applied to an element
     GSAP also transforms (hero CTA button is inside ctaRef's wrapper,
     not the wrapper itself; the WhatsApp CTA is never GSAP-touched). */
  useEffect(() => {
    if (REDUCED) return undefined
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) {
      return undefined
    }
    const els = Array.from(document.querySelectorAll('[data-magnetic]'))
    const cleanups = els.map((el) => {
      const onMove = (e) => {
        const r = el.getBoundingClientRect()
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
        const m = MOTION.magneticMaxPx
        el.style.transform = `translate3d(${(dx * m).toFixed(1)}px, ${(dy * m).toFixed(1)}px, 0)`
      }
      const onLeave = () => {
        el.style.transform = ''
      }
      el.addEventListener('pointermove', onMove, { passive: true })
      el.addEventListener('pointerleave', onLeave, { passive: true })
      return () => {
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
      }
    })
    return () => cleanups.forEach((fn) => fn())
  }, [])

  /* QA / reel-capture hook: read the live scroll progress without
     touching React state. */
  useEffect(() => {
    window.__zunia = {
      getProgress: () => progressRef.current,
      getPointer: () => ({ ...pointerRef.current }),
    }
    // Film hook for QA: select a collection bag and read it back.
    window.__zuniaFilm = {
      selectBag: (id) => selectBag(id),
      getSelected: () => selectedRef.current,
    }
    return () => {
      delete window.__zunia
      delete window.__zuniaFilm
    }
  }, [])

  return (
    <main className="relative bg-soft-black font-body text-ivory">
      {/* Skip link — keyboard users bypass the 900vh film straight to
          the collection. Visually hidden until focused (index.css). */}
      <a href="#collection" className="skip-link">
        Skip to the collection
      </a>
      {!introReady && <Preloader onDone={() => setIntroReady(true)} />}
      <Hero
        progressRef={progressRef}
        pointerRef={pointerRef}
        sceneRef={sceneRef}
        lenisRef={lenisRef}
        introReady={introReady}
        selectedBag={selectedBag}
        onSelectBag={openStudio}
        selectedRef={selectedRef}
      />
      {/* Studio — the Scene 6 landing extended into an interactive
          studio. It scrolls over the same fixed film canvas (no
          second Canvas); bag selection is the shared state above. */}
      <Studio selectedBag={selectedBag} onSelectBag={selectBag} sceneRef={sceneRef} />
      {/* Collection editorial — the Scene 6 landing continued into
          the full collection (every bag in COLLECTION, large and
          unhurried). Same shared selection; onPreview is openStudio
          (select + scroll to #studio), onSelectBag is the scroll-free
          selectBag so scrolling the editorial never yanks the page. */}
      <CollectionEditorial
        selectedBag={selectedBag}
        onSelectBag={selectBag}
        onPreview={openStudio}
      />
      {/* Storytelling — heritage & craft, live 3D macro stages. */}
      <Storytelling sceneRef={sceneRef} />
      {/* Footer — lifted out of Collection.jsx so it stays LAST, after
          the storytelling section. Same markup/classes as before
          (collection-footer styles are standalone in index.css, not
          scoped under .collection-editorial); the collection-reveal
          class is dropped because the Collection gsap.context is
          scoped to its own section — the footer is visible by
          default, never hidden waiting for a reveal that can't run.
          Semantic <footer> so useFooterInView + a11y both find it. */}
      <footer className="collection-footer">
        <p className="collection-footer-wordmark">ZUNIA</p>
        <p className="collection-footer-note">
          Prices shown are placeholders — final prices to be confirmed. WhatsApp ordering opens
          once Faizan supplies the business number; no number is linked until then.
        </p>
        <p className="collection-footer-tagline">Carried in gold light.</p>
      </footer>
      {/* WhatsApp ordering — per-bag CTA (quantity/price message, see
          WhatsAppOrder.jsx buildOrderMessage). Ivory section after
          the footer; the floating icon + mobile sticky bar are fixed
          and hide while the footer is on screen. */}
      <section id="order" className="whatsapp-order-section" aria-label="Order on WhatsApp">
        <div className="whatsapp-order-section-inner">
          <p className="whatsapp-order-kicker">Order on WhatsApp</p>
          <h2 className="whatsapp-order-title">Choose your bag. Message us. It is yours.</h2>
          <WhatsAppOrder
            bag={selectedBagObj}
            colour={orderColour}
            colours={selectedBagObj?.colours}
            onColourChange={setOrderColour}
            quantity={orderQty}
            onQuantityChange={setOrderQty}
          />
        </div>
      </section>
      <FloatingWhatsApp bag={selectedBagObj} colour={orderColour} />
      <StickyOrderBar bag={selectedBagObj} colour={orderColour} quantity={orderQty} />
    </main>
  )
}
