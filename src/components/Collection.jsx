import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { COLLECTION, COLOURWAY_OPTIONS } from '../data/collection.js'
import { WHATSAPP_CONFIGURED, whatsappLink } from '../data/config.js'
import { buildOrderMessage } from './WhatsAppOrder.jsx'

gsap.registerPlugin(ScrollTrigger)

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Collection — Scene 6 panel (inside the sticky film viewport).
 * Three bags as a set; selecting one opens it in the studio with
 * that bag selected (via onSelect → openStudio in App). Prices are
 * PLACEHOLDERS (CREATIVE-DIRECTION.md) — labelled as such, never
 * presented as final. WhatsApp is configured (config.js): the order
 * button below opens wa.me with the selected bag's order message.
 * VIDEO-ONLY FILM (2026-12-01): the panel sits over the
 * hero video at film end — the 3D trio no longer renders behind
 * it; the live 3D render appears once the studio opens.
 *
 * The panel itself is faded in/out by the master ScrollTrigger in
 * Hero.jsx (opacity + pointer-events); this component only renders
 * the content and the selection state.
 *
 * WHATSAPP — the order button reads the number from config.js
 * (WHATSAPP_CONFIGURED / whatsappLink) and opens wa.me with the
 * selected bag's prefilled order message (same buildOrderMessage
 * format as the order section). It is an enabled link while the
 * number is set; only if the number were ever removed would it
 * fall back to a disabled button — with no "coming soon" copy.
 *
 * TRIO NOTE: the film's Scene 6 is a TRIO — only the first three
 * bags render here (COLLECTION.slice(0, 3)), even once the data
 * grows to six bags. The full six-bag presentation lives below in
 * CollectionEditorial. The headline stays "Three silhouettes" for
 * the film trio on purpose.
 */
export default function Collection({ selected, onSelect, panelRef }) {
  const trio = COLLECTION.slice(0, 3)
  const bag = COLLECTION.find((b) => b.id === selected) || COLLECTION[0]
  /* Order link for the currently selected bag — same prefilled
     message format as the order section (name + colour + qty 1 +
     price each), via config.js. Null only if the number is ever
     removed from config.js. */
  const orderLink = WHATSAPP_CONFIGURED
    ? whatsappLink(buildOrderMessage(bag, bag.colourway, 1))
    : null
  return (
    <div
      ref={panelRef}
      className="collection-panel pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4 pb-5 opacity-0 md:px-12 md:pb-8"
      aria-label="The ZUNIA collection"
    >
      <div className="mx-auto max-w-4xl">
        <p className="text-center font-body text-[0.65rem] font-light tracking-[0.35em] text-gold-light/80">
          THE COLLECTION
        </p>
        <h2 className="mt-1 text-center font-display text-3xl font-light leading-tight text-ivory md:text-5xl">
          Three silhouettes, one light.
        </h2>

        <div className="mt-4 grid grid-cols-3 gap-2 md:mt-6 md:gap-4">
          {trio.map((b) => {
            const active = b.id === selected
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelect(b.id)}
                aria-pressed={active}
                className={`group border px-2 py-3 text-left transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold md:px-4 md:py-4 ${
                  active
                    ? 'border-gold bg-gold/10'
                    : 'border-ivory/20 bg-soft-black/60 hover:border-gold/60'
                }`}
              >
                <span className="block font-display text-sm leading-snug text-ivory md:text-xl">
                  {b.name}
                </span>
                <span className="mt-1 hidden font-body text-xs font-light leading-snug text-ivory/65 sm:block">
                  {b.line}
                </span>
                <span className="mt-2 flex items-center gap-2 font-body text-[0.65rem] tracking-[0.18em] text-ivory/70 md:text-xs">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 rounded-full border border-ivory/40"
                    style={{
                      backgroundColor:
                        b.id === 'aurelle' ? '#cbb27a' : b.id === 'nocturne' ? '#171310' : '#2e1f16',
                    }}
                  />
                  {b.colourway}
                </span>
                <span className="mt-1 block font-body text-xs font-normal tracking-[0.08em] text-gold-light md:text-sm">
                  {b.price}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex flex-col items-center gap-2 md:mt-4">
          {orderLink ? (
            <a
              href={orderLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center border border-gold/80 px-8 py-3.5 font-body text-[0.7rem] font-medium uppercase tracking-[0.35em] text-ivory/85 transition-colors duration-300 hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:w-auto"
            >
              Order on WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex w-full items-center justify-center border border-gold/80 px-8 py-3.5 font-body text-[0.7rem] font-medium uppercase tracking-[0.35em] text-ivory/85 transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            >
              Order on WhatsApp
            </button>
          )}
          <p className="text-center font-body text-[0.65rem] font-light leading-relaxed text-ivory/50">
            Selected: {bag.name} in {bag.colourway} · Prices shown are placeholders — final prices to be
            confirmed.
          </p>
          <p className="text-center font-body text-[0.65rem] font-light tracking-[0.18em] text-gold-light/70">
            Tap a bag to open it in the studio.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* CollectionEditorial — the Scene 6 landing continued.                */
/*                                                                    */
/* The film ends at the S6 trio above; this section is the same        */
/* landing, extended into the full collection — one continuous film,   */
/* no disconnected section. It renders EVERY bag in COLLECTION        */
/* (three today, six once the data lands — fully data-driven, no      */
/* per-bag code), as an editorial magazine spread: oversized live     */
/* 3D imagery, asymmetric ivory panels, large Cormorant display       */
/* type, generous negative space. NO grid of identical cards, NO      */
/* filters, NO cart, NO checkout.                                     */
/*                                                                    */
/* IMAGERY — HONEST NOTE. There are no editorial stills in this       */
/* build: no per-bag photographs, no Flow stills, no stock photos.    */
/* Each entry's "image" is the LIVE 3D render itself — the stage is   */
/* a transparent window onto the same fixed film canvas (the S6 trio  */
/* at t=1), and scrolling an entry into view selects that bag so the   */
/* rig brings it forward, large, in the live render. The stage is     */
/* labelled "Live 3D render" on the page so nobody mistakes it for    */
/* a photograph. When the 3D agent lands captured per-bag stills,     */
/* the stage's inner content is the place to mount them (<img          */
/* loading="lazy">, WebP/AVIF <200KB each) — until then, do NOT       */
/* hotlink stock imagery or fake a still here. The 3D model is the    */
/* only thing that rotates; stills are editorial images.              */
/*                                                                    */
/* SELECTION — one shared system only. onSelect is App's scroll-free  */
/* selectBag (the same state + selectedRef the film and studio read). */
/* onPreview is App's openStudio: it selects the bag AND scrolls to   */
/* #studio, so the preview opens with THAT bag selected. No second    */
/* selection system exists in this file.                              */
/*                                                                    */
/* COLOURS — every bag comes in Champagne / Espresso / Noir            */
/* (CREATIVE-DIRECTION.md). The chips below read bag.colours when     */
/* the data carries it, and fall back to those three documented        */
/* colourways — never an invented colour. The chip is the ordering    */
/* colour pick (per the WhatsApp flow: pick bag → pick colour →       */
/* order); the studio keeps its own colour control.                   */
/* DETAILS — only what collection.js carries (bag.details: shape /    */
/* handle / hardware / lining, or a plain list). If the data has no   */
/* details yet, the block is omitted — never invented.                */
/* WHATSAPP — the order button reads the number from config.js and    */
/* opens wa.me with this bag's prefilled order message (chosen        */
/* colour, qty 1, price each — same buildOrderMessage format as the   */
/* order section). Enabled while the number is set.                   */
/* ------------------------------------------------------------------ */

const COLOUR_HEX = { champagne: '#cbb27a', espresso: '#2e1f16', noir: '#171310' }

/** Normalise a bag's colours to [{ id, label, hex }] with text labels. */
function coloursFor(bag) {
  if (Array.isArray(bag.colours) && bag.colours.length > 0) {
    return bag.colours.map((c, i) => {
      if (typeof c === 'string') {
        const id = c.toLowerCase()
        return { id, label: c, hex: COLOUR_HEX[id] || '#c6a15b' }
      }
      const id = String(c.id || c.label || `colour-${i}`).toLowerCase()
      return { id, label: c.label || c.id, hex: c.hex || COLOUR_HEX[id] || '#c6a15b' }
    })
  }
  return COLOURWAY_OPTIONS.map((c) => ({ id: c.id, label: c.label, hex: c.hex }))
}

/** Normalise bag.details to [{ label|null, value }] — [] when absent. */
function detailsRows(bag) {
  const d = bag.details
  if (!d) return []
  if (Array.isArray(d)) {
    return d.filter(Boolean).map((v) => ({ label: null, value: String(v) }))
  }
  if (typeof d === 'object') {
    const order = [
      ['shape', 'Shape'],
      ['handle', 'Handle'],
      ['hardware', 'Hardware'],
      ['lining', 'Lining'],
    ]
    return order
      .filter(([k]) => d[k])
      .map(([k, label]) => ({ label, value: String(d[k]) }))
  }
  return []
}

const COUNT_WORD = { 3: 'Three', 6: 'Six' }

function EditorialBag({ bag, index, selected, onSelect, onPreview }) {
  const colours = coloursFor(bag)
  const details = detailsRows(bag)
  const defaultColour =
    colours.find((c) => c.id === String(bag.colourway || '').toLowerCase()) || colours[0]
  const [chosenColour, setChosenColour] = useState(defaultColour.id)
  const chosen = colours.find((c) => c.id === chosenColour) || colours[0]
  /* Order link for this bag in the chosen colour — same prefilled
     message format as the order section (qty 1, price each).
     Null only if the number is ever removed from config.js. */
  const orderLink = WHATSAPP_CONFIGURED
    ? whatsappLink(buildOrderMessage(bag, chosen.label, 1))
    : null
  const stageRef = useRef(null)
  const tiltRef = useRef(null)
  const num = String(index + 1).padStart(2, '0')
  const isFeature = index === 0
  const align = isFeature ? 'feature' : index % 2 === 1 ? 'left' : 'right'

  /* Scrolling an entry into view selects its bag, so the live 3D
     render behind the stage brings THAT bag forward — the editorial
     is driven by the same selection the film reads. Scroll-free
     selectBag only; this never scrolls anywhere itself. */
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.45) onSelect(bag.id)
      },
      { threshold: [0, 0.45, 0.6] },
    )
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bag.id])

  /* Cursor parallax + hover on the stage frame — C3: the stage
     itself is pointer-events-none, so :hover and onPointerMove on
     it could never fire. The listeners live on the ARTICLE (the
     hit-testable ancestor — elementFromPoint at the stage centre
     already hits the article), but the geometry is always the
     STAGE's rect, and the hover state is a JS-driven `is-hover`
     class on the stage, so the scale + gold glow fire only while
     the pointer is actually over the stage window — not while it
     is over the ivory panel below. Desktop pointer only, subtle
     (±7px / ±5px), eased by the CSS transition on the tilt layer.
     Skipped under reduced motion and on touch. The stage stays
     pointer-events-none, so this adds no hit-test layer and the
     canvas keeps receiving drag/wheel wherever it did before. */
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

  return (
    <article
      id={`collection-${bag.id}`}
      className="collection-entry"
      aria-label={`${bag.name} — ${bag.price}, placeholder price`}
      onPointerMove={onStageMove}
      onPointerLeave={onStageLeave}
    >
      {/* Live-render stage — transparent window onto the fixed film
          canvas (S6 trio at t=1, selected bag brought forward).
          pointer-events-none: nothing here intercepts input; the
          canvas and the panel below own interaction. Hover/parallax
          are driven from the article above (see onStageMove). */}
      <div
        ref={stageRef}
        className={`collection-stage pointer-events-none ${isFeature ? 'is-feature' : ''}`}
      >
        <div ref={tiltRef} className="collection-stage-tilt">
          <div className="collection-stage-frame">
            <div className="collection-stage-frame-inner">
              <div className="collection-stage-glow" aria-hidden="true" />
              <p className="collection-stage-chip">
                Nº {num} — Live 3D render
              </p>
              <p className="collection-stage-hint">Scroll — the bag follows · Open in the studio to rotate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Ivory editorial panel — asymmetric by entry. */}
      <div className={`collection-panel-card collection-reveal align-${align}`}>
        <div className="collection-panel-inner">
          <p className="collection-kicker">
            Nº {num} <span aria-hidden="true">—</span> The Collection
          </p>
          <p className="collection-num" aria-hidden="true">
            {num}
          </p>
          <h3 className="collection-name">{bag.name}</h3>
          <p className="collection-line">{bag.line}</p>

          <p className="collection-price">
            {bag.price}
            <span className="collection-price-note">Placeholder — final price to be confirmed</span>
          </p>

          <div className="collection-colours">
            <p className="collection-label">Colour — {chosen.label}</p>
            <div className="collection-colour-row" role="group" aria-label={`Colour for ${bag.name}`}>
              {colours.map((c) => {
                const active = c.id === chosenColour
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChosenColour(c.id)}
                    aria-pressed={active}
                    className={`collection-colour-chip ${active ? 'is-active' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="collection-colour-dot"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.label}
                  </button>
                )
              })}
            </div>
          </div>

          {details.length > 0 && (
            <dl className="collection-details">
              {details.map((row, i) => (
                <div key={`${row.label || 'detail'}-${i}`} className="collection-detail-row">
                  {row.label && <dt>{row.label}</dt>}
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="collection-actions">
            <button
              type="button"
              onClick={() => onPreview(bag.id)}
              aria-pressed={selected === bag.id}
              className="collection-preview-btn"
            >
              View in 3D — open the studio
            </button>
            {orderLink ? (
              <a
                href={orderLink}
                target="_blank"
                rel="noopener noreferrer"
                className="collection-whatsapp"
              >
                Order on WhatsApp
              </a>
            ) : (
              <button type="button" disabled className="collection-whatsapp">
                Order on WhatsApp
              </button>
            )}
            <p className="collection-order-note">
              {bag.name} in {chosen.label} · {bag.price} — opens WhatsApp with your order
              ready to send.
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}

export function CollectionEditorial({ selectedBag, onSelectBag, onPreview }) {
  const sectionRef = useRef(null)
  const count = COLLECTION.length
  const countWord = COUNT_WORD[count] || String(count)

  /* Scroll reveals — same motion language as the hero/film
     (power3.out, ~1.1s, clip-path + scale-from-inside on the stage
     frames). Content is visible by default; GSAP only hides it when
     it is about to reveal it. Reduced motion: fades only — which
     here means no reveal animation at all, everything lands in its
     final state. */
  useEffect(() => {
    if (REDUCED) return undefined
    const ctx = gsap.context(() => {
      /* Masthead title — masked line reveal (clip-path), not the
         generic fade-up: the title wipes in from the bottom edge
         while the standfirst still uses the standard reveal. The
         masthead sheet itself is excluded from the generic tween
         below so the two never fight on the same element. */
      gsap.from('.collection-masthead-title', {
        clipPath: 'inset(0 0 100% 0)',
        y: 24,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.collection-masthead', start: 'top 88%', toggleActions: 'play none none none' },
      })
      gsap.utils.toArray('.collection-reveal:not(.collection-masthead)').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
        })
      })
      gsap.utils.toArray('.collection-stage-frame').forEach((el) => {
        gsap.from(el, {
          clipPath: 'inset(0 0 100% 0)',
          scale: 1.06,
          duration: 1.3,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
        })
      })
      ScrollTrigger.refresh()
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  /* C2 — hide the fixed film overlay while the editorial is in
     view. The film viewport is fixed behind the page, so without
     this the S6 panel + top bar + hero copy + progress hairline
     show through every transparent stage window, and each stage
     reads as the S6 ending repeated. One mechanism, same pattern
     as the studio-mode dataset in Studio.jsx: this observer writes
     documentElement.dataset.editorial ("in-view" while any part of
     the section is on screen, removed otherwise) and index.css
     hides every hero-viewport layer except the canvas itself
     while it reads "in-view". Threshold 0 / no rootMargin: the
     masthead is ivory and full-bleed, so the overlay is already
     gone well before the first stage window arrives, and it
     returns the moment the section leaves — it never fights the
     studio-mode rule, which owns the studio section above. */
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio > 0) document.documentElement.dataset.editorial = 'in-view'
        else delete document.documentElement.dataset.editorial
      },
      { threshold: [0] },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      delete document.documentElement.dataset.editorial
    }
  }, [])

  return (
    <section
      id="collection"
      ref={sectionRef}
      className="collection-editorial relative z-10"
      aria-label="The ZUNIA collection — every bag"
    >
      {/* Masthead — ivory, full-bleed. */}
      <div className="collection-masthead collection-reveal">
        <p className="collection-kicker">The Collection — Continued</p>
        <h2 className="collection-masthead-title">The collection, up close.</h2>
        <p className="collection-masthead-standfirst">
          {countWord} silhouettes, one light — every bag in the collection, large and unhurried.
          Scroll: the live 3D render follows each bag as it arrives. Open any bag in the studio to
          turn it, change its colour, and order on WhatsApp.
        </p>
        <p className="collection-masthead-rule" aria-hidden="true" />
      </div>

      {COLLECTION.map((bag, i) => (
        <EditorialBag
          key={bag.id}
          bag={bag}
          index={i}
          selected={selectedBag}
          onSelect={onSelectBag}
          onPreview={onPreview}
        />
      ))}
      {/* Footer — LIFTED to App.jsx (2026-11-30 integrator): the
          collection-footer block now renders after <Storytelling />
          so the footer stays last. Do not re-add it here — a second
          footer would double the notes and break useFooterInView. */}
    </section>
  )
}
