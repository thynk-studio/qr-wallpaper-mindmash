import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import jsQR from 'jsqr'
import { readFileSync } from 'node:fs'
import QRCode from 'qrcode'
import { beforeAll, describe, expect, it } from 'vitest'
import { QR_LABEL, QR_MARK_DIAMETER, QR_MARK_ICON_FILL, QR_MARK_MAX_VERSION } from '../config/layout'
import { COMPANY_PLACEHOLDER, NAME_PLACEHOLDER, TITLE_PLACEHOLDER } from '../components/steps/StepAbout'
import { SIZE_PRESETS } from '../config/presets'
import { BRAND, WALLPAPER_BLACK, WALLPAPER_CHARCOAL, WALLPAPER_OFF_WHITE } from '../config/tokens'
import { DEFAULT_BG } from './background'
import { contrastRatio } from './contrast'
import { markFits, renderWallpaper, type QrMarkImages, type RenderResult } from './renderWallpaper'

describe('Mindmash mark in the QR code', () => {
  it('fits typical profile links (no alignment pattern under the center at level H)', () => {
    for (const handle of ['jo', 'danielakun', 'daniela-kunkel', 'daniela-kunkel-1a2b3c4d']) {
      const url = `https://www.linkedin.com/in/${handle}`
      expect(markFits(url)).toBe(true)
      expect(QRCode.create(url, { errorCorrectionLevel: 'H' }).version).toBeLessThanOrEqual(QR_MARK_MAX_VERSION)
    }
  })
  it('is left out for long links, where the code has an alignment pattern in its center', () => {
    expect(markFits(`https://www.linkedin.com/in/${'a'.repeat(40)}`)).toBe(false)
    expect(markFits(`https://www.linkedin.com/in/${'a'.repeat(100)}`)).toBe(false)
  })
})

/*
 * Scan tests on the real rendered wallpaper (DESIGN.md, "QR code drawing"): the renderer draws into a Node canvas,
 * then jsQR decodes the whole image, trying normal and inverted codes. Light modules on a dark wallpaper are an
 * inverted code, so each case also states which kind it is.
 */
const root = new URL('../../', import.meta.url)
let mark: QrMarkImages

beforeAll(async () => {
  GlobalFonts.registerFromPath(new URL('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', root).pathname, 'Manrope Variable')
  // The renderer measures the label's ink on a scratch canvas.
  ;(globalThis as { document?: unknown }).document = { createElement: () => createCanvas(1, 1) }
  // The Node canvas ignores <style> rules inside SVGs (browsers apply them): inline each class's fill first.
  const load = async (file: string) => {
    const svg = readFileSync(new URL(file, root), 'utf8')
    const fills = Object.fromEntries([...svg.matchAll(/\.(cls-\d+)\{fill:([^;}]+);?\}/g)].map((m) => [m[1], m[2]]))
    const inlined = svg.replace(/class="(cls-\d+)"/g, (_, c: string) => `fill="${fills[c]}"`)
    return (await loadImage(Buffer.from(inlined))) as unknown as CanvasImageSource
  }
  mark = { dark: await load('assets/mindmash-mark.svg'), light: await load('assets/mindmash-mark-light.svg') }
})

const URL_ = 'https://www.linkedin.com/in/daniela-kunkel'

function render(bg: string, preset: { width: number; height: number; minScreenRatio?: number } = SIZE_PRESETS.iphone, text = true) {
  const { width: W, height: H } = preset
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D
  const result = renderWallpaper(ctx, W, H, {
    url: URL_,
    bg,
    qrMark: mark,
    minScreenRatio: preset.minScreenRatio,
    ...(text ? { name: 'Daniela Kunkel', title: 'Founder', company: 'THYNK Studio' } : {}),
  })
  const data = ctx.getImageData(0, 0, W, H)
  return { W, H, result, data, pixel: (x: number, y: number) => Array.from(data.data.slice((Math.round(y) * W + Math.round(x)) * 4, (Math.round(y) * W + Math.round(x)) * 4 + 3)) }
}

/** jsQR on the image as it is, trying normal and inverted codes (inverted = it flips its black/white map). */
const decodeBoth = (d: ImageData) => jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' })?.data ?? null
/** jsQR on the image as it is, normal codes only. */
const decodeAsIs = (d: ImageData) => jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data ?? null
/**
 * Inverted codes the way most phone scanners read them: invert the PIXELS, then decode as normal. (jsQR's own
 * "onlyInvert" mode crashes in jsQR 1.4, and "attemptBoth" inverts after thresholding, see below.)
 */
const decodePixelInverted = (d: ImageData) => {
  const px = new Uint8ClampedArray(d.data)
  for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) px[i + c] = 255 - px[i + c]
  return jsQR(px, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data ?? null
}

const hex = (rgb: number[]) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()

/**
 * `jsqrBoth`: what jsQR's "attemptBoth" returns on the full iPhone wallpaper, as measured. It is false on a custom indigo: jsQR
 * inverts its black/white map rather than the image, and its thresholding treats the flat indigo above/left of the code
 * differently from below/right, so half of the quiet zone flips. Pure black and the default gradient are not affected.
 * The pixel-inverted decode reads indigo at every size. Scan indigo with a real phone before the pitch.
 */
const CASES: { name: string; bg: string; modules: string; inverted: boolean; jsqrBoth: boolean }[] = [
  { name: 'Black (#191919)', bg: WALLPAPER_BLACK, modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'a custom pure black', bg: BRAND.black, modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'Charcoal', bg: WALLPAPER_CHARCOAL, modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'a custom indigo', bg: BRAND.indigo, modules: BRAND.white, inverted: true, jsqrBoth: false },
  { name: 'Off-white (#F9F9F9)', bg: WALLPAPER_OFF_WHITE, modules: BRAND.black, inverted: false, jsqrBoth: true },
  { name: 'the default gradient (Mindmash)', bg: DEFAULT_BG, modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'the Custom gradient (Bottom, navy and indigo)', bg: 'gradient:bottom:#0E1A27:#5363EE', modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'a light custom gradient', bg: 'gradient:bottom:#F4F1E8:#FFFFFF', modules: BRAND.black, inverted: false, jsqrBoth: true },
  { name: 'a custom white', bg: '#FFFFFF', modules: BRAND.black, inverted: false, jsqrBoth: true },
  { name: 'a custom lime', bg: BRAND.lime, modules: BRAND.black, inverted: false, jsqrBoth: true },
  { name: 'a custom red', bg: '#E4002B', modules: BRAND.white, inverted: true, jsqrBoth: true },
  { name: 'a custom sky blue', bg: '#7DD3FC', modules: BRAND.black, inverted: false, jsqrBoth: true },
  { name: 'a custom dark green', bg: '#14532D', modules: BRAND.white, inverted: true, jsqrBoth: true },
]

describe('rendered wallpapers scan, with the center mark', () => {
  it.each(CASES)('on $name ($modules modules, inverted: $inverted)', ({ bg, modules, inverted, jsqrBoth }) => {
    const { result, data } = render(bg)
    expect(result.markSkipped).toBe(false)
    expect(result.textColor).toBe(modules)
    // Dark modules read as they are; light-on-dark (inverted) codes read only once inverted.
    expect(decodeAsIs(data)).toBe(inverted ? null : URL_)
    expect(decodePixelInverted(data)).toBe(inverted ? URL_ : null)
    expect(decodeBoth(data)).toBe(jsqrBoth ? URL_ : null)
    expect(result.qrContrast).toBeGreaterThanOrEqual(4.5)
    expect(result.textPasses).toBe(true)
  })

  it.each([
    ['iPhone 1179 × 2556', SIZE_PRESETS.iphone],
    ['short phone 1080 × 2400 (fits 18:9)', SIZE_PRESETS.android],
    ['very tall 1080 × 2640', { width: 1080, height: 2640 }],
  ])('scans on the %s preset (gradients Default and Custom, Black, Charcoal, Off-white, a custom indigo)', (_, preset) => {
    for (const bg of [DEFAULT_BG, 'gradient:bottom:#0E1A27:#5363EE', WALLPAPER_BLACK, WALLPAPER_CHARCOAL, WALLPAPER_OFF_WHITE]) expect(decodeBoth(render(bg, preset).data)).toBe(URL_)
    expect(decodePixelInverted(render(BRAND.indigo, preset).data)).toBe(URL_)
  })

  it.each(CASES)('$name: cleared ring around the mark, mark circle in the module color', ({ bg, modules }) => {
    const { result, pixel } = render(bg)
    const { x, y, size } = result.qrBox
    const cx = x + size / 2
    const cy = y + size / 2
    const d = size * QR_MARK_DIAMETER
    // In the clear ring (between the mark's circle and the cleared circle): only wallpaper, never module color.
    const ringR = (d / 2) * ((1 + QR_MARK_ICON_FILL) / 2)
    for (let a = 0; a < 360; a += 15) {
      const px = hex(pixel(cx + ringR * Math.cos((a * Math.PI) / 180), cy + ringR * Math.sin((a * Math.PI) / 180)))
      expect(contrastRatio(px, modules)).toBeGreaterThan(3)
    }
    // Just inside the mark's circle edge: the circle is drawn in the module color (navy reads as dark with black modules).
    const edge = pixel(cx, cy - (d / 2) * QR_MARK_ICON_FILL * 0.97)
    expect(contrastRatio(hex(edge), modules)).toBeLessThan(1.5)
  })
})

describe('empty name, title and company on the exported wallpaper', () => {
  it('draws no placeholder words, only the label, and the code still scans', () => {
    const { width: W, height: H } = SIZE_PRESETS.iphone
    const canvas = createCanvas(W, H)
    const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D
    const drawn: string[] = []
    const fillText = ctx.fillText.bind(ctx)
    ctx.fillText = (text: string, x: number, y: number, maxWidth?: number) => {
      drawn.push(text)
      return maxWidth === undefined ? fillText(text, x, y) : fillText(text, x, y, maxWidth)
    }
    renderWallpaper(ctx, W, H, { url: URL_, name: '', title: '', company: '', bg: DEFAULT_BG, qrMark: mark })
    expect(drawn).toEqual([QR_LABEL])
    const words = [NAME_PLACEHOLDER, TITLE_PLACEHOLDER, COMPANY_PLACEHOLDER, 'Your Name', 'Your Title', 'Company'].map((w) => w.toLowerCase())
    for (const text of drawn) for (const w of words) expect(text.toLowerCase()).not.toContain(w)
    expect(decodeBoth(ctx.getImageData(0, 0, W, H))).toBe(URL_)
  })
})

describe('label and layout on the rendered wallpaper', () => {
  // The text sits closer to the QR code (GAP_TEXT_TO_QR, about 30 % less than before); the QR code and the label keep
  // the place they had with the full GAP_TO_QR (values measured on the 1179 × 2556 iPhone wallpaper before the change).
  it('iPhone: the last text line ends 39 px above the QR area; the QR code and label did not move', () => {
    const { W, data, result } = render(BRAND.black)
    expect(result.qrBox.y).toBe(1308)
    expect(result.labelInk.top).toBeCloseTo(1980.9, 1)
    let lastInk = -1
    // A row counts as ink when at least 2 pixels are near white (channel sum within 120 of white).
    for (let y = Math.round(result.safeTop); y < result.qrBox.y; y++) {
      let n = 0
      for (let x = Math.round(W * 0.2); x < W * 0.8; x++) {
        const i = (y * W + x) * 4
        if (765 - data.data[i] - data.data[i + 1] - data.data[i + 2] < 120) n++
      }
      if (n >= 2) lastInk = y
    }
    expect(result.qrBox.y - lastInk - 1).toBe(39)
    // Still well clear of the clock zone.
    expect(result.contentTop - result.safeTop).toBeGreaterThan(100)
  })

  it.each([
    ['iPhone', SIZE_PRESETS.iphone],
    ['short phone', SIZE_PRESETS.android],
  ])('%s: "LET’S CONNECT!" spans exactly the visible modules and is centered on them', (_, preset) => {
    const { result } = render(DEFAULT_BG, preset)
    const { modulesX, modulesWidth } = result.qrBox
    expect(Math.abs(result.labelInk.left - modulesX)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(result.labelInk.right - (modulesX + modulesWidth))).toBeLessThanOrEqual(1.5)
  })

  it.each([
    ['iPhone', SIZE_PRESETS.iphone],
    ['short phone', SIZE_PRESETS.android],
    ['very tall', { width: 1080, height: 2640 }],
  ])('%s: everything stays inside the safe zone', (_, preset) => {
    const { result } = render(DEFAULT_BG, preset)
    const r: RenderResult = result
    expect(r.overflow).toBe(false)
    expect(r.contentTop).toBeGreaterThanOrEqual(r.safeTop)
    expect(r.contentBottom).toBeLessThanOrEqual(r.safeBottom)
  })
})
