/**
 * ZUNIA collection — data only. Prices are PLACEHOLDERS from
 * CREATIVE-DIRECTION.md (Faizan sets the real prices later).
 * Never invent a price, a heritage claim, or a testimonial here.
 * WhatsApp number is TBD — the order button ships as a placeholder
 * and is NOT linked to any number until Faizan supplies one.
 *
 * 6 bags: the 3 locked ones (Aurelle / Nocturne / Voyage) + 3 new
 * 3D variants (Ombeline / Thaïs / Lunelle). Every bag lists the
 * same 3 colourways (Champagne / Espresso / Noir); `details` are
 * honest generic shape/handle/hardware/lining notes only.
 *
 * IMAGERY HONESTY: every bag's `imagery` is '3d-variant-render' —
 * the oversized collection imagery is a real render of its 3D
 * variant captured from the scene. There are NO AI Studio / Flow
 * editorial stills in this build: AI editorial stills are PENDING
 * device-browser work (same status as the Flow clips) and must not
 * be presented as rotating product imagery. `model` says what each
 * bag's 3D source is: 'glb-3d' (Blender-built Aurelle GLB) or
 * 'procedural-3d-variant' (same rig, silhouette variant).
 */

export const COLLECTION = [
  {
    id: 'aurelle',
    name: 'Aurelle Tote',
    line: 'Structured top handle, day to evening.',
    colourway: 'Champagne',
    price: 'Rs 89,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Structured tote, tapered body wider at the base',
      handle: 'Top handle + shoulder strap',
      hardware: 'Gold-tone clasp, medallion, rings and feet',
      lining: 'Dark espresso lining',
    },
    model: 'glb-3d',
    imagery: '3d-variant-render',
  },
  {
    id: 'nocturne',
    name: 'Nocturne Clutch',
    line: 'Slim evening piece, gold frame.',
    colourway: 'Noir',
    price: 'Rs 64,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Slim, flat evening clutch',
      handle: 'No handle or strap — carried in hand',
      hardware: 'Gold-tone frame and clasp',
      lining: 'Dark lining',
    },
    model: 'procedural-3d-variant',
    imagery: '3d-variant-render',
  },
  {
    id: 'voyage',
    name: 'Voyage Hobo',
    line: 'Soft shoulder silhouette, everyday carry.',
    colourway: 'Espresso',
    price: 'Rs 74,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Soft shoulder hobo, taller body',
      handle: 'Top handle + shoulder strap',
      hardware: 'Gold-tone rings and clasp',
      lining: 'Dark lining',
    },
    model: 'procedural-3d-variant',
    imagery: '3d-variant-render',
  },
  {
    id: 'ombeline',
    name: 'Ombeline Top-Handle',
    line: 'Boxy structured top-handle, short handles.',
    colourway: 'Champagne',
    price: 'Rs 79,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Boxy structured top-handle, wider than tall',
      handle: 'Short top handles',
      hardware: 'Gold-tone clasp, medallion, rings and feet',
      lining: 'Dark espresso lining',
    },
    model: 'procedural-3d-variant',
    imagery: '3d-variant-render',
  },
  {
    id: 'thais',
    name: 'Thaïs Crossbody',
    line: 'Flat shoulder bag, long strap, hands-free.',
    colourway: 'Espresso',
    price: 'Rs 69,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Flat shoulder bag, slim depth',
      handle: 'Long shoulder strap, no top handle',
      hardware: 'Gold-tone rings and clasp',
      lining: 'Dark lining',
    },
    model: 'procedural-3d-variant',
    imagery: '3d-variant-render',
  },
  {
    id: 'lunelle',
    name: 'Lunelle Mini',
    line: 'Small scaled tote with a top handle.',
    colourway: 'Noir',
    price: 'Rs 54,500',
    pricePlaceholder: true,
    colours: ['Champagne', 'Espresso', 'Noir'],
    details: {
      shape: 'Small scaled tote',
      handle: 'Top handle',
      hardware: 'Gold-tone clasp, medallion, rings and feet',
      lining: 'Dark espresso lining',
    },
    model: 'procedural-3d-variant',
    imagery: '3d-variant-render',
  },
]

/** Prefilled WhatsApp message for a picked bag (number TBD). */
export function whatsappMessage(bag) {
  if (bag) {
    return `Hello Zunia, I would like to order the ${bag.name} in ${bag.colourway}. Please share availability and price.`
  }
  return 'Hello Zunia, I would like to know more about your collection. Please share availability and price.'
}

/* ------------------------------------------------------------------ */
/* Studio options (src/components/Studio.jsx). These are UI option   */
/* definitions only — no prices, no claims, no invented product       */
/* facts. The `id` values are the exact strings Studio passes to the  */
/* 3D scene API (window.__zuniaScene / sceneRef): setPreset,          */
/* setColourway, setHardware, setLighting, setLightIntensity,         */
/* setFinish. Colourway ids match COLOURWAY_NAMES in                 */
/* src/three/materials.js ('champagne' | 'espresso' | 'noir').        */
/* ------------------------------------------------------------------ */

/** 8 camera presets — the studio's angles on the selected bag. */
export const CAMERA_PRESETS = [
  { id: 'front', label: 'Front' },
  { id: 'three-quarter', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
  { id: 'macro-clasp', label: 'Macro clasp' },
  { id: 'macro-stitching', label: 'Macro stitching' },
  { id: 'interior', label: 'Interior' },
]

/** Colourways — swatch + text label together, never colour alone. */
export const COLOURWAY_OPTIONS = [
  { id: 'champagne', label: 'Champagne', hex: '#cbb27a' },
  { id: 'espresso', label: 'Espresso', hex: '#2e1f16' },
  { id: 'noir', label: 'Noir', hex: '#171310' },
]

/** Hardware — gold is the ZUNIA default; silver is the alternate. */
export const HARDWARE_OPTIONS = [
  { id: 'gold', label: 'Gold' },
  { id: 'silver', label: 'Silver' },
]

/** Lighting presets for the studio rig. */
export const LIGHTING_OPTIONS = [
  { id: 'studio-warm', label: 'Studio Warm' },
  { id: 'evening', label: 'Evening' },
  { id: 'daylight', label: 'Daylight' },
]

/** Material finishes. */
export const FINISH_OPTIONS = [
  { id: 'premium-leather', label: 'Premium leather' },
  { id: 'suede', label: 'Suede' },
  { id: 'smooth-matte', label: 'Smooth matte' },
  { id: 'glossy', label: 'Glossy' },
]

/** Light-intensity slider bounds (multiplier, 1 = the preset default). */
export const LIGHT_INTENSITY = { min: 0.5, max: 1.5, step: 0.05, default: 1 }
