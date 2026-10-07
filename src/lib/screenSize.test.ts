import { describe, expect, it } from 'vitest'
import { SIZE_PRESETS } from '../config/presets'
import { guessPreset, isPlausiblePhone, type DetectedScreen } from './screenSize'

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
