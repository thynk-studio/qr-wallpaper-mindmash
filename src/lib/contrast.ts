export const LIGHT_TEXT = '#FFFFFF'
export const DARK_TEXT = '#111111'

/** WCAG AA for normal text. */
export const MIN_CONTRAST = 4.5

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

export function isValidHex(value: string): boolean {
  return HEX.test(value.trim())
}

/** Returns "#RRGGBB" uppercase, or null. Accepts 3- or 6-digit, with or without "#". */
export function normalizeHex(value: string): string | null {
  const m = value.trim().match(HEX)
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return `#${h.toUpperCase()}`
}

function hexToRgb(hex: string): [number, number, number] {
  const h = (normalizeHex(hex) ?? '#000000').slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

/** WCAG 2.x relative luminance. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Picks whichever of light/dark text has the higher contrast on this background. */
export function pickTextColor(bg: string): { color: string; ratio: number } {
  const light = contrastRatio(bg, LIGHT_TEXT)
  const dark = contrastRatio(bg, DARK_TEXT)
  return light >= dark ? { color: LIGHT_TEXT, ratio: light } : { color: DARK_TEXT, ratio: dark }
}

/**
 * QR contrast gate (DESIGN.md, "Client decision", approved by the client): the QR modules against the lowest point
 * behind them. Below QR_HINT_CONTRAST step 3 shows a hint; below QR_BLOCK_CONTRAST Save is blocked.
 */
export const QR_HINT_CONTRAST = 4.5
export const QR_BLOCK_CONTRAST = 3

/** What the QR contrast gate does at this contrast: nothing, a hint on step 3, or a hint and Save blocked. */
export function qrGate(contrast: number): 'ok' | 'hint' | 'block' {
  return contrast >= QR_HINT_CONTRAST ? 'ok' : contrast >= QR_BLOCK_CONTRAST ? 'hint' : 'block'
}
