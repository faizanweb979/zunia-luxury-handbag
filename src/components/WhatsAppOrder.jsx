import { useState } from 'react'
import { WHATSAPP_CONFIGURED, whatsappLink } from '../data/config.js'
import { COLOURWAY_OPTIONS } from '../data/collection.js'

const MIN_QTY = 1
const MAX_QTY = 5

const COLOUR_HEX = Object.fromEntries(
  COLOURWAY_OPTIONS.map((c) => [c.id, c.hex]),
)

/**
 * Personalised prefilled WhatsApp message for an order.
 * Exact format (per the WhatsApp build brief):
 *   "Hello Zunia, I would like to order the [Bag Name] in [Colour].
 *    Quantity: [Qty]. Price: [Price] each. Please share availability
 *    and delivery details."
 * No bag picked: the general-enquiry message.
 * `colour` is the display label (e.g. 'Champagne'); `qty` defaults
 * to 1. `bag.price` is the placeholder PKR price string from
 * collection.js (e.g. 'Rs 89,500').
 */
export function buildOrderMessage(bag, colour, qty = 1) {
  if (!bag) {
    return 'Hello Zunia, I would like to know more about your collection. Please share availability and price.'
  }
  const colourLabel = colour || bag.colourway || 'Champagne'
  const quantity = Math.min(Math.max(Number(qty) || 1, MIN_QTY), MAX_QTY)
  return `Hello Zunia, I would like to order the ${bag.name} in ${colourLabel}. Quantity: ${quantity}. Price: ${bag.price} each. Please share availability and delivery details.`
}

/** 'Rs 89,500' -> 89500. Placeholder strings only; never invents a price. */
export function priceValue(price) {
  const n = parseInt(String(price || '').replace(/[^0-9]/g, ''), 10)
  return Number.isFinite(n) ? n : 0
}

/** 179000 -> 'Rs 179,000'. */
export function formatPrice(value) {
  return `Rs ${Number(value || 0).toLocaleString('en-US')}`
}

/** Hex for a colour label ('Champagne' -> '#cbb27a'); gold fallback. */
function hexForColour(label) {
  if (!label) return '#c6a15b'
  return COLOUR_HEX[String(label).toLowerCase()] || '#c6a15b'
}

/**
 * WhatsAppOrder — the per-bag order CTA.
 *
 * Props:
 *   bag      — a COLLECTION bag object, or null (general enquiry)
 *   colour   — selected colour label, e.g. 'Champagne'
 *              (defaults to bag.colourway). Shown as text + swatch,
 *              never colour alone.
 *   colours  — optional array of colour labels to offer as a picker;
 *              when given with onColourChange the picker renders here.
 *   onColourChange — (label) => void, optional
 *   quantity / onQuantityChange — optional controlled quantity;
 *              uncontrolled (internal state, default 1) when omitted.
 *
 * Quantity stepper 1–5: changes the shown total AND the prefilled
 * message. Prices are the collection.js PLACEHOLDERS — labelled as
 * such on the page; Faizan sets the real prices later.
 *
 * TBD state (no number in config.js): the CTA reads
 * "Order on WhatsApp — number coming soon", is disabled and links
 * nowhere — no href, no wa.me link anywhere. Once a number is set
 * in config.js, the same CTA becomes an <a> opening the wa.me URL
 * (encoded message) in a new tab.
 */
export function WhatsAppOrder({
  bag = null,
  colour = null,
  colours = null,
  onColourChange = null,
  quantity: controlledQty,
  onQuantityChange = null,
}) {
  const [internalQty, setInternalQty] = useState(1)
  const qty =
    typeof controlledQty === 'number' ? controlledQty : internalQty
  const setQty = (next) => {
    const clamped = Math.min(Math.max(next, MIN_QTY), MAX_QTY)
    if (onQuantityChange) onQuantityChange(clamped)
    setInternalQty(clamped)
  }

  const colourLabel = colour || bag?.colourway || 'Champagne'
  const message = buildOrderMessage(bag, colourLabel, qty)
  const link = whatsappLink(message)

  const unit = bag ? priceValue(bag.price) : 0
  const total = unit * qty

  return (
    <div className="whatsapp-order">
      {bag ? (
        <div className="whatsapp-order-summary">
          <p className="whatsapp-order-name">{bag.name}</p>
          <p className="whatsapp-order-colour">
            <span
              className="whatsapp-order-dot"
              style={{ backgroundColor: hexForColour(colourLabel) }}
              aria-hidden="true"
            />
            <span>{colourLabel}</span>
          </p>
          <p className="whatsapp-order-price">
            {bag.price} each
            {bag.pricePlaceholder ? (
              <span className="whatsapp-order-price-note">
                {' '}
                — price shown is a placeholder
              </span>
            ) : null}
          </p>
          <div className="whatsapp-order-qty-row">
            <span className="whatsapp-order-qty-label" id="whatsapp-qty-label">
              Quantity
            </span>
            <div
              className="whatsapp-order-qty"
              role="group"
              aria-labelledby="whatsapp-qty-label"
            >
              <button
                type="button"
                className="whatsapp-order-qty-btn"
                onClick={() => setQty(qty - 1)}
                disabled={qty <= MIN_QTY}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="whatsapp-order-qty-value" aria-live="polite">
                {qty}
              </span>
              <button
                type="button"
                className="whatsapp-order-qty-btn"
                onClick={() => setQty(qty + 1)}
                disabled={qty >= MAX_QTY}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <span className="whatsapp-order-total">
              Total&nbsp;{formatPrice(total)}
            </span>
          </div>
        </div>
      ) : (
        <p className="whatsapp-order-summary whatsapp-order-general">
          Enquire about the collection — pick a bag above, or message us
          for availability and prices.
        </p>
      )}

      {Array.isArray(colours) && colours.length > 0 && onColourChange ? (
        <div className="whatsapp-order-colours" role="group" aria-label="Choose a colour">
          {colours.map((c) => {
            const label = typeof c === 'string' ? c : c.label
            const active = label === colourLabel
            return (
              <button
                key={label}
                type="button"
                onClick={() => onColourChange(label)}
                aria-pressed={active}
                className={`whatsapp-order-colour-chip${active ? ' is-active' : ''}`}
              >
                <span
                  className="whatsapp-order-dot"
                  style={{ backgroundColor: hexForColour(label) }}
                  aria-hidden="true"
                />
                {label}
              </button>
            )
          })}
        </div>
      ) : null}

      {WHATSAPP_CONFIGURED && link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          data-magnetic
          className="whatsapp-order-cta"
        >
          Order on WhatsApp
        </a>
      ) : (
        <button
          type="button"
          disabled
          data-magnetic
          title="WhatsApp number coming soon — Faizan will supply it"
          className="whatsapp-order-cta is-tbd"
        >
          Order on WhatsApp — number coming soon
        </button>
      )}
      {!WHATSAPP_CONFIGURED ? (
        <p className="whatsapp-order-note">
          Ordering opens on WhatsApp once the number is supplied — no
          payment is taken on this site.
        </p>
      ) : null}
    </div>
  )
}

export default WhatsAppOrder
