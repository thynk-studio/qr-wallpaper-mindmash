import { afterEach, describe, expect, it, vi } from 'vitest'
import { SIZE_PRESETS } from '../config/presets'
import { detectPlatform, guessPreset, isPlausiblePhone, type DetectedScreen } from './screenSize'

const phone = (width: number, height: number, dpr = 3): DetectedScreen => ({ isPhone: true, width, height, dpr })

describe('isPlausiblePhone', () => {
  it.each([
    [1206, 2622, 3],
    [1179, 2556, 3],
    [750, 1334, 2],
    [1080, 2400, 2.625],
    [1440, 3120, 3.5],
  ])('accepts %i × %i', (w, h, dpr) => {
    expect(isPlausiblePhone(phone(w, h, dpr))).toBe(true)
  })
  it.each([
    [0, 0, 1], // no screen info
    [980, 1743, 1], // "desktop site" with dpr 1
    [2048, 2732, 2], // tablet
    [1206, 1206, 3], // square
    [400, 900, 1.5], // too few pixels
  ])('rejects %i × %i', (w, h, dpr) => {
    expect(isPlausiblePhone(phone(w, h, dpr))).toBe(false)
  })
})

describe('guessPreset', () => {
  it('picks by platform', () => {
    expect(guessPreset('android')).toBe('android')
    expect(guessPreset('ios')).toBe('iphone')
    expect(guessPreset('other')).toBe('iphone')
  })
})

describe('fallback sizes', () => {
  it('uses the DESIGN.md shapes', () => {
    expect(Object.values(SIZE_PRESETS).map((p) => `${p.id} ${p.width}x${p.height}`)).toEqual(['iphone 1179x2556', 'android 1080x2400'])
  })
  it('the iPhone size stays safe on every Face ID iPhone shape', () => {
    for (const [w, h] of [[1170, 2532], [1179, 2556], [1206, 2622], [1260, 2736], [1290, 2796], [1320, 2868]]) {
      expect(h / w).toBeGreaterThanOrEqual(SIZE_PRESETS.iphone.minScreenRatio)
    }
  })
})

describe('detectPlatform (decides which steps the Saved screen shows)', () => {
  // Node has its own read-only navigator: stub it per case.
  afterEach(() => vi.unstubAllGlobals())
  const as = (userAgent: string, maxTouchPoints = 0) => {
    vi.stubGlobal('navigator', { userAgent, maxTouchPoints })
    return detectPlatform()
  }
  it.each([
    ['iPhone (Safari)', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 5, 'ios'],
    ['iPhone (Chrome)', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/129.0 Mobile/15E148 Safari/604.1', 5, 'ios'],
    ['iPad (iPadOS asks for the desktop site)', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 5, 'ios'],
    ['Android phone', 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36', 5, 'android'],
    ['Samsung Internet', 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36', 5, 'android'],
    ['Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 0, 'other'],
    ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36', 0, 'other'],
    ['Linux desktop', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36', 0, 'other'],
  ] as const)('%s', (_, ua, touch, expected) => {
    expect(as(ua, touch)).toBe(expected)
  })
})
