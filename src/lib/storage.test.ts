import { beforeEach, describe, expect, it } from 'vitest'
import { backgroundSummary, backgroundValue, DEFAULT_BACKGROUND, DEFAULT_BG, normalizeBackground, parseBackground, parseGradient } from './background'
import { clearData, loadData, saveData, type SavedData } from './storage'

const store = new Map<string, string>()
const localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
}
;(globalThis as { window?: unknown }).window = { localStorage }

const data: SavedData = { url: 'danielakun', name: 'Daniela', title: '', company: '', bg: 'gradient:bottom:#0E1A27:#5363EE', gradient: { style: 'bottom', base: '#0E1A27', glow: '#5363EE' }, qrOnly: true }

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
  it('the default is the Mindmash gradient', () => {
    expect(DEFAULT_BG).toBe('gradient:mindmash:#0E1A27:#5363EE')
  })

  it('round-trips solids and gradients canonically', () => {
    expect(normalizeBackground('c2f84b')).toBe('#C2F84B')
    expect(normalizeBackground('#F5F4EF')).toBe('#F5F4EF')
    expect(normalizeBackground('gradient:bottom:#0e1a27:#5363ee')).toBe('gradient:bottom:#0E1A27:#5363EE')
    expect(parseBackground('gradient:bottom:#FFFFFF:#EEEEEE')).toEqual({ kind: 'gradient', style: 'bottom', base: '#FFFFFF', glow: '#EEEEEE' })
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
    expect(DEFAULT_BACKGROUND).toEqual({ kind: 'gradient', style: 'mindmash', base: '#0E1A27', glow: '#5363EE' })
  })

  it('reads the remembered gradient, or nothing if it is invalid', () => {
    expect(parseGradient({ style: 'bottom', base: '#000', glow: 'c2f84b' })).toEqual({ style: 'bottom', base: '#000000', glow: '#C2F84B' })
    for (const style of ['top', 'corner', 'diagonal']) expect(parseGradient({ style, base: '#000', glow: 'c2f84b' })).toBeNull()
    expect(parseGradient({ style: 'spiral', base: '#000000', glow: '#FFFFFF' })).toBeNull()
    expect(parseGradient({ base: '#000000', glowTopLeft: '#FFFFFF', glowRight: '#000000' })).toBeNull()
    expect(parseGradient('gradient:top:#000000:#FFFFFF')).toBeNull()
  })

  it('Mindmash is stored with its fixed colors; other colors in the stored value are ignored', () => {
    expect(parseBackground('gradient:mindmash:#FFFFFF:#E4002B')).toEqual({ kind: 'gradient', style: 'mindmash', base: '#0E1A27', glow: '#5363EE' })
    expect(normalizeBackground('gradient:mindmash:#ffffff:#e4002b')).toBe('gradient:mindmash:#0E1A27:#5363EE')
    expect(backgroundValue({ kind: 'gradient', style: 'mindmash', base: '#FFFFFF', glow: '#000000' })).toBe('gradient:mindmash:#0E1A27:#5363EE')
    // The remembered settings keep the user's colors, so Custom (Bottom) gets them back.
    expect(parseGradient({ style: 'mindmash', base: '#202020', glow: '#E4002B' })).toEqual({ style: 'mindmash', base: '#202020', glow: '#E4002B' })
  })

  it('Step 4 summary: the gradient style, the preset name, or the hex for a custom color', () => {
    const sum = (v: string) => backgroundSummary(parseBackground(v)!)
    expect(sum('gradient:mindmash:#0E1A27:#5363EE')).toBe('Gradient, Default')
    expect(sum('gradient:bottom:#0E1A27:#5363EE')).toBe('Gradient, Custom')
    expect(['#191919', '#212121', '#E3E3E3', '#5363EE'].map(sum)).toEqual(['Black', 'Charcoal', 'Off-white', '#5363EE'])
    // Earlier preset values are custom colors now.
    expect(['#000000', '#F5F4EF', '#100F10', '#1E1E1E'].map(sum)).toEqual(['#000000', '#F5F4EF', '#100F10', '#1E1E1E'])
  })

  it.each(['top', 'corner', 'diagonal'])('migration: a stored %s gradient becomes the default (Mindmash)', (style) => {
    expect(normalizeBackground(`gradient:${style}:#202020:#E4002B`)).toBe('gradient:mindmash:#0E1A27:#5363EE')
    expect(normalizeBackground(`gradient:${style}:#0E1A27:#5363EE`)).toBe('gradient:mindmash:#0E1A27:#5363EE')
  })

  it('migration: earlier solid values stay valid as they are (#000000, #F5F4EF, a solid indigo)', () => {
    expect(normalizeBackground('#000000')).toBe('#000000')
    expect(normalizeBackground('#F5F4EF')).toBe('#F5F4EF')
    expect(normalizeBackground('#5363EE')).toBe('#5363EE')
    expect(normalizeBackground('#5363ee')).toBe('#5363EE')
  })
})
