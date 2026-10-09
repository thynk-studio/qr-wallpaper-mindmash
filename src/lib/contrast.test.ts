import { describe, expect, it } from 'vitest'
import { ACCEPTED_CONTRAST_EXCEPTIONS, BRAND, GLOW_STOPS, GRADIENT_DEFAULT, GRADIENT_GEOMETRY, GRADIENT_STYLE_NAMES, GRADIENT_STYLES, isCustomizableStyle, MINDMASH_GRADIENT, UI_CONTRAST_CHECKS, WALLPAPER_BLACK, WALLPAPER_CHARCOAL, WALLPAPER_CONTRAST_CHECKS, WALLPAPER_OFF_WHITE, WALLPAPER_PRESETS, WELCOME_BACKGROUND, UI } from '../config/tokens'
import { CONTENT_AREA, gradientAt, gradientColorsIn, gradientCss, swatchCss, themeFor, wallpaperTheme, type Gradient } from './background'
import { contrastRatio, normalizeHex, qrGate } from './contrast'

const solid = (hex: string) => wallpaperTheme({ kind: 'solid', hex })
const gradient = (g: Gradient) => wallpaperTheme({ kind: 'gradient', ...g })
const worst = (fg: string, behind: string[]) => Math.min(...behind.map((c) => contrastRatio(fg, c)))

describe('contrast math', () => {
  it('matches WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1)
  })
  it('normalizes hex', () => {
    expect(normalizeHex('c2f84b')).toBe('#C2F84B')
    expect(normalizeHex('#abc')).toBe('#AABBCC')
    expect(normalizeHex('#12345')).toBeNull()
  })
})

// ACCEPTED EXCEPTION, NEEDS THE OWNER'S DECISION (tokens.ts): the save error box colors as specified. The test pins the
// measured ratios and that they are below the minimum, so a change is noticed; it does not lower any threshold.
describe('accepted contrast exceptions (owner decision pending)', () => {
  it.each(ACCEPTED_CONTRAST_EXCEPTIONS)('$name ($fg on $bg) measures $measured:1, below $min:1', ({ fg, bg, min, measured }) => {
    expect(contrastRatio(fg, bg)).toBeCloseTo(measured, 2)
    expect(contrastRatio(fg, bg)).toBeLessThan(min)
  })
  it('none of them is in the list that must pass', () => {
    for (const e of ACCEPTED_CONTRAST_EXCEPTIONS) expect(UI_CONTRAST_CHECKS.some((c) => c.fg === e.fg && c.bg === e.bg)).toBe(false)
  })
})

describe('interface tokens meet WCAG AA', () => {
  it.each(UI_CONTRAST_CHECKS)('$name ($fg on $bg) ≥ $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min)
  })
  it.each(WALLPAPER_CONTRAST_CHECKS)('$name ($fg on $bg) ≥ $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min)
  })
})

describe('wallpaper colors (DESIGN.md §7)', () => {
  it('offers Black, Charcoal, Off-white and the gradient (indigo, lime and white only as custom colors)', () => {
    expect(WALLPAPER_PRESETS.map((p) => `${p.name} ${p.value}`)).toEqual(['Black #191919', 'Charcoal #3D3D3D', 'Off-white #F9F9F9', 'Gradient gradient'])
    // The wallpaper Off-white is its own token; the app page color stays as it was.
    expect(UI.page).toBe('#F5F4EF')
  })

  // Text color = QR module color (no card): the theme's `text` is both.
  it.each([
    ['Black', WALLPAPER_BLACK, BRAND.white, BRAND.lime],
    ['Charcoal', WALLPAPER_CHARCOAL, BRAND.white, BRAND.lime],
    ['a custom indigo', BRAND.indigo, BRAND.white, BRAND.white],
    ['Off-white', WALLPAPER_OFF_WHITE, BRAND.black, BRAND.black],
    ['an earlier black (#000000, now a custom color)', '#000000', BRAND.white, BRAND.lime],
    ['an earlier Off-white (#F5F4EF, now a custom color)', '#F5F4EF', BRAND.black, BRAND.black],
    ['a custom white', BRAND.white, BRAND.black, BRAND.black],
    ['a custom lime', BRAND.lime, BRAND.black, BRAND.black],
  ])('on %s: text and QR %s, label %s', (_, bg, text, label) => {
    const t = solid(bg)
    expect(t.text).toBe(text)
    expect(t.label).toBe(label)
    expect(t.light).toBe(text === BRAND.black)
  })

  it('the default gradient (Mindmash) gives white text, a white QR code and a lime label', () => {
    expect(GRADIENT_DEFAULT).toEqual({ style: 'mindmash', base: '#0E1A27', glow: '#5363EE' })
    const t = gradient(GRADIENT_DEFAULT)
    expect(t.text).toBe(BRAND.white)
    expect(t.label).toBe(BRAND.lime)
    expect(t.contrast).toBeGreaterThanOrEqual(4.5)
  })

  it.each(GRADIENT_STYLES.filter(isCustomizableStyle))('a light user gradient (%s) switches to black, reaching 4.5:1 everywhere behind the content', (style) => {
    const g: Gradient = { style, base: '#F4F1E8', glow: '#FFFFFF' }
    const t = gradient(g)
    expect(t.text).toBe(BRAND.black)
    expect(worst(t.text, gradientColorsIn(g))).toBeGreaterThanOrEqual(4.5)
    expect(worst(t.label, gradientColorsIn(g))).toBeGreaterThanOrEqual(4.5)
  })

  it('a gradient is judged by its WORST point, not its average', () => {
    const g: Gradient = { style: 'bottom', base: '#202020', glow: '#FFFFFF' }
    const t = gradient(g)
    const behind = gradientColorsIn(g)
    expect(t.contrast).toBe(Math.max(worst(BRAND.white, behind), worst(BRAND.black, behind)))
    expect(worst(t.text, behind)).toBe(t.contrast)
  })

  it('lime is used for the label only where it reaches 4.5:1 against every pixel behind it', () => {
    expect(themeFor(['#000000', '#5363EE']).label).toBe(BRAND.white) // indigo behind part of the label
    expect(themeFor(['#000000'], ['#000000', '#0E1A27']).label).toBe(BRAND.lime)
  })

  // Every custom solid (a 16-step grid over the whole RGB cube): text, QR modules and label reach 4.5:1.
  const steps = Array.from({ length: 16 }, (_, i) => Math.round((i * 255) / 15))
  const all = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase())))
  it(`any custom solid keeps text, QR and label ≥ 4.5:1 (${all.length} colors)`, () => {
    const failures = all.filter((hex) => {
      const t = solid(hex)
      return contrastRatio(t.text, hex) < 4.5 || contrastRatio(t.label, hex) < 4.5
    })
    expect(failures).toEqual([])
  })

  // Custom gradients: either every content color reaches 4.5:1 against the lowest point behind it, or the gate
  // reports it (hint below 4.5, Save blocked below 3).
  const palette = ['#000000', '#0E1A27', '#5363EE', '#3545D6', '#C2F84B', '#F5F4EF', '#FFFFFF', '#808080', '#E4002B', '#FFDD00']
  const gradients = GRADIENT_STYLES.flatMap((style) => palette.flatMap((base) => palette.map((glow) => ({ style, base, glow }))))
  it(`any custom gradient either passes 4.5:1 or is caught by the gate (${gradients.length} gradients)`, () => {
    const missed = gradients.filter((g) => {
      const t = gradient(g)
      const behind = gradientColorsIn(g)
      const passes = worst(t.text, behind) >= 4.5 && worst(t.label, behind) >= 4.5
      return !passes && qrGate(t.contrast) === 'ok'
    })
    expect(missed).toEqual([])
  })

  it('the QR gate: hint below 4.5:1, Save blocked below 3:1', () => {
    expect(qrGate(21)).toBe('ok')
    expect(qrGate(4.5)).toBe('ok')
    expect(qrGate(4.49)).toBe('hint')
    expect(qrGate(3)).toBe('hint')
    expect(qrGate(2.99)).toBe('block')
  })
})

describe('the gradient (DESIGN.md §7, ported from the ConnAct edition)', () => {
  it('keeps ConnAct\'s stop positions; the styles are Custom (Bottom) and Default (Mindmash), in that order', () => {
    expect(GLOW_STOPS.map(([p]) => p)).toEqual([0, 0.22, 0.45, 0.7, 1])
    expect(GRADIENT_STYLES).toEqual(['bottom', 'mindmash'])
    expect(GRADIENT_STYLE_NAMES).toEqual({ bottom: 'Custom', mindmash: 'Default' })
    expect(gradientCss(GRADIENT_DEFAULT)).toBe(WELCOME_BACKGROUND)
  })

  it('bands use the CSS direction and reach; the chip and thumbnails are exactly the wallpaper gradient', () => {
    expect(gradientCss({ ...GRADIENT_DEFAULT, style: 'bottom' })).toMatch(/^linear-gradient\(0deg, rgba\(83, 99, 238, 0\.6\) 0%, .* rgba\(83, 99, 238, 0\) 48%\), #0E1A27$/)
    for (const style of GRADIENT_STYLES) expect(swatchCss({ ...GRADIENT_DEFAULT, style })).toBe(gradientCss({ ...GRADIENT_DEFAULT, style }))
  })

  // DESIGN.md §7: Bottom's glow (brightest point 0.55–0.75), and the QR area (x 22–78 %, y 48–78 %) stays readable:
  // glow at most 0.25 there. Whether that is readable is decided by the scan tests and the contrast gate.
  const QR_AREA_MAX_GLOW = 0.25
  const glowStats = (style: (typeof GRADIENT_STYLES)[number]) => {
    const [W, H] = [1179, 2556]
    const g: Gradient = { style, base: '#000000', glow: '#FFFFFF' }
    let brightest = 0
    let qr = 0
    let sum = 0
    let n = 0
    for (let y = 0; y < H; y += 12)
      for (let x = 0; x < W; x += 12) {
        const a = gradientAt(g, x + 0.5, y + 0.5, W, H)[0] / 255
        brightest = Math.max(brightest, a)
        sum += a
        n++
        if (x > 0.22 * W && x < 0.78 * W && y > 0.48 * H && y < 0.78 * H) qr = Math.max(qr, a)
      }
    return { brightest, qr, mean: sum / n }
  }
  it('Bottom is clearly visible and keeps the QR area readable', () => {
    const s = glowStats('bottom')
    expect(s.brightest).toBeGreaterThanOrEqual(0.55)
    expect(s.brightest).toBeLessThanOrEqual(0.75)
    expect(s.qr).toBeLessThanOrEqual(QR_AREA_MAX_GLOW)
    expect(GRADIENT_GEOMETRY.bottom.peak).toBeLessThanOrEqual(1)
  })

  it('Bottom: plain Background where the glow has faded (top edge), Glow at its peak opacity at the bottom edge', () => {
    const [W, H] = [1179, 2556]
    const g: Gradient = { style: 'bottom', base: '#000000', glow: '#FFFFFF' }
    expect(gradientAt(g, W / 2, 0, W, H)).toEqual([0, 0, 0])
    expect(gradientAt(g, W / 2, H, W, H)[0]).toBeCloseTo(GRADIENT_GEOMETRY.bottom.peak * 255, 1)
  })

  it('the default gradient keeps the content area dark: white reaches 7:1 everywhere there', () => {
    expect(worst(BRAND.white, gradientColorsIn(GRADIENT_DEFAULT, CONTENT_AREA))).toBeGreaterThanOrEqual(7)
  })
})

describe('the Mindmash gradient (fixed, the Welcome screen look)', () => {
  const MM: Gradient = { style: 'mindmash', base: '#FFFFFF', glow: '#FFFFFF' }

  it('is the Welcome screen background exactly, whatever colors are stored with it', () => {
    expect(gradientCss(MM)).toBe(WELCOME_BACKGROUND)
    expect(gradientCss({ ...MM, base: '#000000', glow: '#E4002B' })).toBe(WELCOME_BACKGROUND)
    expect(swatchCss(MM)).toBe(WELCOME_BACKGROUND)
    expect(isCustomizableStyle('mindmash')).toBe(false)
  })

  it('computed pixels: navy where both glows have faded, the indigo peak at the top left', () => {
    const [W, H] = [1179, 2556]
    expect(gradientAt(MM, W * 0.5, H, W, H).map(Math.round)).toEqual([14, 26, 39])
    expect(gradientAt(MM, -0.05 * W, -0.05 * H, W, H).map(Math.round)).toEqual([83, 99, 238])
  })

  // DESIGN.md §7: the lime glow stays weak behind the QR code (quiet zone included) and the text lines.
  it('the lime glow behind the content stays weak, and white text and QR reach 7:1 there', () => {
    const [W, H] = [1179, 2556]
    const lime = MINDMASH_GRADIENT.layers[0]
    let qrLime = 0
    for (let y = 0.48 * H; y <= 0.78 * H; y += 10)
      for (let x = 0.22 * W; x <= 0.78 * W; x += 10) {
        const t = Math.hypot((x - lime.centerX * W) / (lime.radiusX * W), (y - lime.centerY * H) / (lime.radiusY * H))
        const i = lime.stops.findIndex(([p]) => p >= t)
        const a = i <= 0 ? (i === 0 ? lime.stops[0][1] : 0) : lime.stops[i - 1][1] + ((lime.stops[i][1] - lime.stops[i - 1][1]) * (t - lime.stops[i - 1][0])) / (lime.stops[i][0] - lime.stops[i - 1][0])
        qrLime = Math.max(qrLime, a)
      }
    expect(qrLime).toBeLessThanOrEqual(0.3)
    const t = gradient(MM)
    expect(t.text).toBe(BRAND.white)
    expect(worst(BRAND.white, gradientColorsIn(MM, CONTENT_AREA))).toBeGreaterThanOrEqual(7)
  })
})
