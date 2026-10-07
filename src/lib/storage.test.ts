import { beforeEach, describe, expect, it } from 'vitest'
import { backgroundValue, DEFAULT_BACKGROUND, DEFAULT_BG, normalizeBackground, parseBackground, parseGradient } from './background'
import { clearData, loadData, saveData, type SavedData } from './storage'

const store = new Map<string, string>()
const localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
}
;(globalThis as { window?: unknown }).window = { localStorage }

const data: SavedData = { url: 'danielakun', name: 'Daniela', title: '', company: '', bg: 'gradient:top:#0E1A27:#5363EE', gradient: { style: 'top', base: '#0E1A27', glow: '#5363EE' }, qrOnly: true }

describe('storage', () => {
  beforeEach(() => store.clear())

  it('saves and loads under its own key (never another edition’s)', () => {
    expect(saveData(data)).toBe('ok')
    expect([...store.keys()]).toEqual(['qr-wallpaper-mindmash:v1'])
    expect(loadData()).toEqual(data)
  })

  it('"Delete my data" removes everything', () => {
    saveData(data)
    clearData()
    expect(store.size).toBe(0)
    expect(loadData()).toBeNull()
  })
})

describe('stored backgrounds', () => {
  it('the default is the gradient: style Top, Background navy, Glow indigo', () => {
    expect(DEFAULT_BG).toBe('gradient:top:#0E1A27:#5363EE')
  })

  it('round-trips solids and gradients canonically', () => {
    expect(normalizeBackground('c2f84b')).toBe('#C2F84B')
    expect(normalizeBackground('#F5F4EF')).toBe('#F5F4EF')
    expect(normalizeBackground('gradient:corner:#0e1a27:#5363ee')).toBe('gradient:corner:#0E1A27:#5363EE')
    for (const style of ['top', 'corner', 'diagonal', 'bottom'] as const)
      expect(parseBackground(`gradient:${style}:#FFFFFF:#EEEEEE`)).toEqual({ kind: 'gradient', style, base: '#FFFFFF', glow: '#EEEEEE' })
    expect(backgroundValue(parseBackground(DEFAULT_BG)!)).toBe(DEFAULT_BG)
  })

  it.each([
    'image',
    'gradient:hero',
    'gradient:#0E1A27,#5363EE,#C2F84B',
    'gradient:left:#000000:#111111',
    'gradient:top:#000000',
    'gradient:top:#000:#111',
    'gradient:top:#000000:#11111G',
    'url(evil)',
    '',
    42,
    null,
  ])('rejects %j; the app then falls back to the default gradient', (value) => {
    expect(parseBackground(value)).toBeNull()
    expect(normalizeBackground(value)).toBeNull()
    expect(DEFAULT_BACKGROUND).toEqual({ kind: 'gradient', style: 'top', base: '#0E1A27', glow: '#5363EE' })
  })

  it('reads the remembered gradient, or nothing if it is invalid', () => {
    expect(parseGradient({ style: 'diagonal', base: '#000', glow: 'c2f84b' })).toEqual({ style: 'diagonal', base: '#000000', glow: '#C2F84B' })
    expect(parseGradient({ style: 'spiral', base: '#000000', glow: '#FFFFFF' })).toBeNull()
    expect(parseGradient({ base: '#000000', glowTopLeft: '#FFFFFF', glowRight: '#000000' })).toBeNull()
    expect(parseGradient('gradient:top:#000000:#FFFFFF')).toBeNull()
  })
})
