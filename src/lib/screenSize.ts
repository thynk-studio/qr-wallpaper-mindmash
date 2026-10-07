import type { PresetId } from '../config/presets'

export type DetectedScreen = {
  /** True on phones (touch + small screen). Tablets and desktops use presets. */
  isPhone: boolean
  width: number
  height: number
  dpr: number
}

export function detectScreen(): DetectedScreen {
  const dpr = window.devicePixelRatio || 1
  const sw = window.screen.width
  const sh = window.screen.height
  const shortSide = Math.min(sw, sh)
  const longSide = Math.max(sw, sh)

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const touch = (navigator.maxTouchPoints ?? 0) > 0
  const isPhone = coarse && touch && shortSide < 600

  return {
    isPhone,
    width: Math.round(shortSide * dpr),
    height: Math.round(longSide * dpr),
    dpr,
  }
}

/**
 * True if a detected size looks like a real phone screen in portrait. Guards against odd values
 * (desktop mode, zoomed displays, emulators) — if it fails, the person picks their phone type instead.
 */
export function isPlausiblePhone({ width, height, dpr }: DetectedScreen): boolean {
  const ratio = height / width
  return width >= 640 && width <= 1800 && height >= 1136 && height <= 3600 && ratio >= 1.6 && ratio <= 2.6 && dpr >= 1.5
}

/** Best preset for a phone whose exact size is unknown. */
export function guessPreset(platform: Platform): PresetId {
  return platform === 'android' ? 'android' : 'iphone'
}

export type Platform = 'ios' | 'android' | 'other'

export function detectPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'other'
}
