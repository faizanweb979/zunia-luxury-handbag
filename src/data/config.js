/**
 * ZUNIA — WhatsApp configuration. SINGLE SOURCE OF TRUTH.
 *
 * Every WhatsApp entry point on the site (the per-bag order CTA in
 * WhatsAppOrder.jsx, the floating icon, the mobile sticky bar, and
 * the existing disabled buttons in Collection.jsx / Studio.jsx)
 * must read the business number from here — never hardcode a number
 * in a component, and never invent one.
 *
 * HOW TO GO LIVE: Faizan supplies the WhatsApp Business number in
 * international format with no '+', no spaces, no dashes, e.g.
 * '923001234567'. Set WHATSAPP_NUMBER below to exactly that string.
 * Nothing else changes: every CTA then builds its wa.me link from
 * this value automatically.
 *
 * WHILE TBD (WHATSAPP_NUMBER === ''): whatsappLink() returns null,
 * so every CTA renders its disabled "number coming soon" state and
 * links nowhere — zero wa.me links anywhere on the site.
 */

export const WHATSAPP_NUMBER = '' // TBD — Faizan to supply in international format, e.g. '923001234567'. Do not invent.

/** True once Faizan has supplied the number. */
export const WHATSAPP_CONFIGURED = WHATSAPP_NUMBER.length > 0

/**
 * Build the wa.me link for a prefilled message.
 * Returns null while the number is TBD (callers render the disabled
 * TBD state). When set, returns the full URL with the message
 * percent-encoded via encodeURIComponent, opened in a new tab by
 * the caller (target="_blank" + rel="noopener noreferrer").
 */
export function whatsappLink(message) {
  if (!WHATSAPP_NUMBER) return null
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
