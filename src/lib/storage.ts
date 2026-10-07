import type { Gradient } from './background'

export type SavedData = {
  /** The LinkedIn profile name (the part after linkedin.com/in/). */
  url: string
  name: string
  title: string
  company: string
  /** "#RRGGBB" or "gradient:style:#base:#glow" (see background.ts) */
  bg: string
  /** The gradient's style and colors, kept while a solid color is chosen. */
  gradient: Gradient
  /** "Show QR code only": the wallpaper leaves out name, title and company (the fields keep their text). */
  qrOnly: boolean
}

const KEY = 'qr-wallpaper-mindmash:v1'

function parse(raw: string | null): Partial<SavedData> | null {
  if (!raw) return null
  const parsed: unknown = JSON.parse(raw)
  return parsed && typeof parsed === 'object' ? (parsed as Partial<SavedData>) : null
}

export function loadData(): Partial<SavedData> | null {
  try {
    return parse(window.localStorage.getItem(KEY))
  } catch {
    return null
  }
}

/** Saves everything. Returns 'ok', or 'failed' if the browser doesn't allow saving. */
export function saveData(data: SavedData): 'ok' | 'failed' {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
    return 'ok'
  } catch {
    return 'failed'
  }
}

export function clearData(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Storage unavailable: nothing to delete.
  }
}
