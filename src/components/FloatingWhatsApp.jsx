import { useEffect, useState } from 'react'
import { WHATSAPP_CONFIGURED, whatsappLink } from '../data/config.js'
import { buildOrderMessage } from './WhatsAppOrder.jsx'

/**
 * True while the site footer (.collection-footer, or a plain
 * <footer>) is on screen. The floating icon and the sticky order
 * bar both hide then, so neither ever covers footer content.
 * Shared hook — StickyOrderBar imports it from here.
 */
export function useFooterInView() {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const footer = document.querySelector('.collection-footer, footer')
    if (!footer || typeof IntersectionObserver === 'undefined') {
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.05 },
    )
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])
  return inView
}

/** WhatsApp glyph — drawn in currentColor so the gold/ivory
    treatment comes from CSS, never the garish green default. */
function WhatsAppGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.26.86 5.82 2.42a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.29-.17-1.47.39.38-1.43-.18-.29a8.2 8.2 0 0 1-1.25-4.38c.01-4.54 3.7-8.24 8.25-8.24ZM8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.87.86-.87 2.07 0 1.22.89 2.39 1.01 2.56.12.17 1.75 2.67 4.23 3.74.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.78-.73 2.03-1.43.25-.71.25-1.31.18-1.44-.07-.12-.27-.19-.57-.32-.3-.14-1.78-.88-2.05-.98-.27-.1-.47-.14-.67.15-.2.29-.77.97-.94 1.17-.17.2-.35.22-.65.07-.29-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.04-.17-.29-.02-.45.13-.6.13-.13.29-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.66-.51h-.57Z" />
    </svg>
  )
}

/**
 * FloatingWhatsApp — subtle floating WhatsApp icon, bottom-right.
 *
 * Gold on ivory (border + glyph in champagne gold, ivory disc) —
 * never the garish green default. Small (48px), sits above the
 * mobile sticky order bar so it never covers it, and hides while
 * the footer is on screen so it never covers footer content.
 * Respects reduced motion (CSS: no transition under
 * prefers-reduced-motion).
 *
 * TBD state (no number in config.js): a disabled button titled
 * "WhatsApp number coming soon" — links nowhere. Once a number is
 * set, the same icon becomes an <a> opening the general-enquiry
 * wa.me link in a new tab.
 *
 * Props: bag / colour — when the integrator passes the currently
 * selected bag, the icon opens with that bag's order message;
 * otherwise the general-enquiry message.
 */
export function FloatingWhatsApp({ bag = null, colour = null }) {
  const footerInView = useFooterInView()
  const message = buildOrderMessage(bag, colour, 1)
  const link = whatsappLink(message)
  const hidden = footerInView ? ' is-hidden' : ''

  if (WHATSAPP_CONFIGURED && link) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={`whatsapp-float${hidden}`}
        aria-label="Message Zunia on WhatsApp"
        title="Message Zunia on WhatsApp"
      >
        <WhatsAppGlyph />
      </a>
    )
  }
  return (
    <button
      type="button"
      disabled
      className={`whatsapp-float is-tbd${hidden}`}
      aria-label="WhatsApp number coming soon"
      title="WhatsApp number coming soon"
    >
      <WhatsAppGlyph />
    </button>
  )
}

export default FloatingWhatsApp
