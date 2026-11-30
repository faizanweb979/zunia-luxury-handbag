import { WHATSAPP_CONFIGURED, whatsappLink } from '../data/config.js'
import { buildOrderMessage, formatPrice, priceValue } from './WhatsAppOrder.jsx'
import { useFooterInView } from './FloatingWhatsApp.jsx'

/**
 * StickyOrderBar — mobile sticky order bar.
 *
 * Visible on small screens only (CSS hides it at >= 640px), fixed
 * to the bottom of the viewport: selected bag name + price on the
 * left, "Order on WhatsApp" on the right. It slides away while the
 * footer is on screen (useFooterInView) so it never overlaps the
 * footer, and the floating WhatsApp icon sits above it on mobile
 * (see .whatsapp-float CSS) so the two never overlap either.
 * Safe-area inset is honoured so it never sits under a phone's
 * home indicator.
 *
 * Props:
 *   bag      — a COLLECTION bag object, or null (bar hidden when null)
 *   colour   — selected colour label, e.g. 'Champagne'
 *   quantity — quantity to encode in the message (default 1);
 *              the quantity stepper lives in WhatsAppOrder.
 *
 * TBD state (no number in config.js): the CTA reads
 * "Order on WhatsApp — number coming soon", is disabled and links
 * nowhere. Once a number is set in config.js, the same CTA becomes
 * an <a> opening the wa.me URL (encoded message) in a new tab.
 */
export function StickyOrderBar({ bag = null, colour = null, quantity = 1 }) {
  const footerInView = useFooterInView()
  if (!bag) return null

  const colourLabel = colour || bag.colourway || 'Champagne'
  const message = buildOrderMessage(bag, colourLabel, quantity)
  const link = whatsappLink(message)
  const hidden = footerInView ? ' is-hidden' : ''

  return (
    <div
      className={`sticky-order-bar${hidden}`}
      role="region"
      aria-label="Order this bag"
    >
      <div className="sticky-order-info">
        <span className="sticky-order-name">
          {bag.name} · {colourLabel}
        </span>
        <span className="sticky-order-price">
          {formatPrice(priceValue(bag.price) * Math.max(quantity, 1))}
          {bag.pricePlaceholder ? (
            <span className="sticky-order-price-note"> · placeholder</span>
          ) : null}
        </span>
      </div>
      {WHATSAPP_CONFIGURED && link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="sticky-order-cta"
        >
          Order on WhatsApp
        </a>
      ) : (
        <button
          type="button"
          disabled
          title="WhatsApp number coming soon — Faizan will supply it"
          className="sticky-order-cta is-tbd"
        >
          Order on WhatsApp — number coming soon
        </button>
      )}
    </div>
  )
}

export default StickyOrderBar
