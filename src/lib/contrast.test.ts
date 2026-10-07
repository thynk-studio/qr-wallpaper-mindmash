import { describe, expect, it } from 'vitest'
import { BRAND, GLOW_STOPS, GRADIENT_DEFAULT, GRADIENT_GEOMETRY, GRADIENT_STYLES, OFF_WHITE, UI_CONTRAST_CHECKS, WALLPAPER_CONTRAST_CHECKS, WALLPAPER_PRESETS } from '../config/tokens'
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

describe('interface tokens meet WCAG AA', () => {
  it.each(UI_CONTRAST_CHECKS)('$name ($fg on $bg) ≥ $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min)
  })
  it.each(WALLPAPER_CONTRAST_CHECKS)('$name ($fg on $bg) ≥ $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min)
  })
})

describe('wallpaper colors (DESIGN.md §7)', () => {
  it('offers Black, Indigo, Off-white and the gradient (lime and white only as custom colors)', () => {
    expect(WALLPAPER_PRESETS.map((p) => `${p.name} ${p.value}`)).toEqual(['Black #000000', 'Indigo #5363EE', 'Off-white #F5F4EF', 'Gradient gradient'])
  })

  // Text color = QR module color (no card): the theme's `text` is both.
  it.each([
    ['black', BRAND.black, BRAND.white, BRAND.lime],
    ['indigo', BRAND.indigo, BRAND.white, BRAND.white],
    ['Off-white', OFF_WHITE, BRAND.black, BRAND.black],
    ['a custom white', BRAND.white, BRAND.black, BRAND.black],
    ['a custom lime', BRAND.lime, BRAND.black, BRAND.black],
  ])('on %s: text and QR %s, label %s', (_, bg, text, label) => {
    const t = solid(bg)
    expect(t.text).toBe(text)
    expect(t.label).toBe(label)
    expect(t.light).toBe(text === BRAND.black)
  })

  it('the default gradient (Top, navy, indigo glow) gives white text, a white QR code and a lime label', () => {
    expect(GRADIENT_DEFAULT).toEqual({ style: 'top', base: '#0E1A27', glow: '#5363EE' })
    const t = gradient(GRADIENT_DEFAULT)
    expect(t.text).toBe(BRAND.white)
    expect(t.label).toBe(BRAND.lime)
    expect(t.contrast).toBeGreaterThanOrEqual(4.5)
  })

  it.each(GRADIENT_STYLES)('a light user gradient (%s) switches to black, reaching 4.5:1 everywhere behind the content', (style) => {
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
  it('keeps ConnAct\'s stop positions; the default (Top) has its stronger Mindmash glow', () => {
    expect(GLOW_STOPS.map(([p]) => p)).toEqual([0, 0.22, 0.45, 0.7, 1])
    expect(gradientCss(GRADIENT_DEFAULT)).toBe(
      'radial-gradient(150% 70% at 20% -8%, rgba(83, 99, 238, 0.75) 0%, rgba(83, 99, 238, 0.4554) 22%, rgba(83, 99, 238, 0.2143) 45%, rgba(83, 99, 238, 0.0804) 70%, rgba(83, 99, 238, 0) 100%), #0E1A27',
    )
  })

  it('bands use the CSS direction and reach; the chip and thumbnails are exactly the wallpaper gradient', () => {
    expect(gradientCss({ ...GRADIENT_DEFAULT, style: 'bottom' })).toMatch(/^linear-gradient\(0deg, rgba\(83, 99, 238, 0\.6\) 0%, .* rgba\(83, 99, 238, 0\) 48%\), #0E1A27$/)
    expect(gradientCss({ ...GRADIENT_DEFAULT, style: 'diagonal' })).toMatch(/^linear-gradient\(160deg, rgba\(83, 99, 238, 0\.7\) 0%, .* 52%\), #0E1A27$/)
    for (const style of GRADIENT_STYLES) expect(swatchCss({ ...GRADIENT_DEFAULT, style })).toBe(gradientCss({ ...GRADIENT_DEFAULT, style }))
  })

  // DESIGN.md §7: every style puts about as much glow on screen as Bottom (mean within 10 %; brightest point 0.55–0.75,
  // Diagonal's 0.7 sits in the top-left corner, behind the clock), and the QR area (x 22–78 %, y 48–78 %) stays readable:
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
  it.each(GRADIENT_STYLES)('%s is about as visible as Bottom and keeps the QR area readable', (style) => {
    const bottom = glowStats('bottom')
    const s = glowStats(style)
    expect(s.brightest).toBeGreaterThanOrEqual(0.55)
    expect(s.brightest).toBeLessThanOrEqual(0.75)
    expect(s.mean).toBeGreaterThanOrEqual(bottom.mean * 0.9)
    expect(s.qr).toBeLessThanOrEqual(QR_AREA_MAX_GLOW)
    expect(GRADIENT_GEOMETRY[style].peak).toBeLessThanOrEqual(1)
  })

  it.each(GRADIENT_STYLES)('%s: plain Background where the glow has faded, Glow at its peak opacity at its start', (style) => {
    const [W, H] = [1179, 2556]
    const g: Gradient = { style, base: '#000000', glow: '#FFFFFF' }
    // Strongest point of each style: the ellipse center, or the band's starting edge.
    const geo = GRADIENT_GEOMETRY[style]
    const peak = geo.kind === 'ellipse' ? [geo.centerX * W, geo.centerY * H] : { diagonal: [0, 0], bottom: [W / 2, H] }[style as 'diagonal' | 'bottom']
    const faded = { top: [W / 2, H], corner: [W / 2, 0], diagonal: [W, H], bottom: [W / 2, 0] }[style]
    expect(gradientAt(g, faded[0], faded[1], W, H)).toEqual([0, 0, 0])
    expect(gradientAt(g, peak[0], peak[1], W, H)[0]).toBeCloseTo(geo.peak * 255, 1)
  })

  it('the default gradient keeps the content area dark: white reaches 7:1 everywhere there', () => {
    expect(worst(BRAND.white, gradientColorsIn(GRADIENT_DEFAULT, CONTENT_AREA))).toBeGreaterThanOrEqual(7)
  })
})
