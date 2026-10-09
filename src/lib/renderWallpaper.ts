import QRCode from 'qrcode'
import * as L from '../config/layout'
import { colorsIn, DEFAULT_BACKGROUND, fillBackground, parseBackground, themeFor } from './background'
import { contrastRatio } from './contrast'
import { QR_MARK_CIRCLE_SHARE } from './qrMark'

/** The two versions of the Mindmash mark: navy circle (with black modules) and white circle (with white modules). */
export type QrMarkImages = { dark: CanvasImageSource; light: CanvasImageSource }

export type WallpaperInput = {
  /** Clean LinkedIn URL, or null to draw a placeholder. */
  url: string | null
  name?: string
  title?: string
  company?: string
  /** "#RRGGBB" or "gradient:style:#base:#glow" (see background.ts) */
  bg: string
  /** Mindmash mark for the center of the QR code. */
  qrMark?: QrMarkImages | null
  /**
   * Shortest screen (height ÷ width) this image may end up on. Phones fill the screen, so on a shorter
   * screen they crop the top and bottom; the content then stays inside the safe zone there too.
   * Leave out for an exact, detected screen size.
   */
  minScreenRatio?: number
}

export type RenderResult = {
  /** True if the content could not fit inside the safe zone even at minimum size. */
  overflow: boolean
  /** Final QR area width (modules plus quiet zone) as a fraction of the wallpaper width. */
  qrRatio: number
  /** How much the gaps, line heights, text and QR code flexed to fit (1 / QR_WIDTH = as designed). */
  fit: Fit
  /** Name, title, company and QR modules. */
  textColor: string
  labelColor: string
  /** Light background: black text and modules. */
  light: boolean
  /** Lowest contrast of any text line (name, title, company, label) against what's actually behind it. */
  textContrast: number
  /** True when every line meets WCAG AA for its size (3:1 large, 4.5:1 normal). */
  textPasses: boolean
  /** Lowest contrast of the QR modules against the wallpaper behind the QR area, quiet zone included. */
  qrContrast: number
  /** True when the mark was requested but left out because the link is too long for it (see QR_MARK_MAX_VERSION). */
  markSkipped: boolean
  /** Lines that had to shrink below their floor to fit on one line (should not happen within the field limits). */
  belowFloor: string[]
  /** How far each of name, title and company shrank to fit (1 = normal size). */
  lineFit: number[]
  /** 1 or 2: a long name wraps to a second line after shrinking to its floor. */
  nameLines: number
  /** The QR area and its visible modules (without the quiet zone), and the label's measured ink, in px. */
  qrBox: { x: number; y: number; size: number; modulesX: number; modulesWidth: number }
  labelInk: { left: number; right: number; top: number; bottom: number }
  contentTop: number
  contentBottom: number
  safeTop: number
  safeBottom: number
}

type TextInfo = { widths: number[]; lh: number; size: number; weight: number; belowFloor?: boolean; fit?: number; lines?: number }
type Block = {
  height: number
  gapBefore: number
  text?: TextInfo
  label?: boolean
  qr?: { size: number; visible: number }
  /** Exact ink box of the label relative to the block's x/y (for checks). */
  ink?: { left: number; right: number; top: number; bottom: number }
  draw: (y: number, color: string) => void
}

const font = (weight: number, size: number) => `${weight} ${size}px ${L.CANVAS_FONT}`

/** Font shorthands the renderer uses, so the caller can wait for them to load (Manrope 700, 400 and 800). */
export const RENDER_FONTS = [...new Set([L.NAME_WEIGHT, L.META_WEIGHT, L.LABEL_WEIGHT, L.PLACEHOLDER_WEIGHT])].map((w) => font(w, 40))

/** WCAG large text: ≥ 18.66 CSS px bold or ≥ 24 CSS px regular, on a phone ~390 CSS px wide. */
export function isLargeText(sizePx: number, weight: number, wallpaperWidth: number): boolean {
  const css = (sizePx / wallpaperWidth) * 390
  return weight >= 700 ? css >= 18.66 : css >= 24
}

/** Adds a rounded rectangle to the current path (no beginPath, so many shapes can be filled at once). */
function addRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  addRoundRect(ctx, x, y, w, h, r)
}

/**
 * Splits text into lines no wider than `maxW` at the current font: at spaces, after hyphens
 * ("Kunkel-" / "Schönberger"), and inside a single word only if that word alone is too wide.
 */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const fits = (t: string) => ctx.measureText(t).width <= maxW
  const lines: string[] = []
  let cur = ''
  const pieces = text
    .trim()
    .split(/\s+/)
    .flatMap((word) => word.split(/(?<=-)(?=.)/).map((part, i) => ({ part, glue: i === 0 ? ' ' : '' })))
  for (const { part, glue } of pieces) {
    const next = cur ? `${cur}${glue}${part}` : part
    if (fits(next)) {
      cur = next
      continue
    }
    if (cur) lines.push(cur)
    cur = ''
    // A word too wide for a line of its own: fill lines character by character.
    for (const ch of fits(part) ? [part] : [...part]) {
      if (cur && !fits(cur + ch)) {
        lines.push(cur)
        cur = ch
      } else cur += ch
    }
  }
  if (cur) lines.push(cur)
  return lines
}

/**
 * The name: one line if it fits the QR area at 60 % of its size or more (shrinking in small steps). A longer
 * name wraps to two lines (again shrinking in small steps to the 60 % floor). Only if two lines still
 * don't fit does it go below the floor, just far enough, so it never overflows the QR area.
 */
function nameBlock(ctx: CanvasRenderingContext2D, W: number, text: string, base: number, maxW: number, gapBefore: number): Block {
  const tryFit = (maxLines: number, fits: (f: number) => string[] | null) => {
    for (let f = 1; f >= L.NAME_MIN_FIT - 1e-9; f -= 0.025) {
      const lines = fits(f)
      if (lines && lines.length <= maxLines) return { f, lines }
    }
    return null
  }
  const atSize = (f: number) => {
    ctx.font = font(L.NAME_WEIGHT, base * f)
    return ctx
  }
  const oneLine = tryFit(1, (f) => (atSize(f).measureText(text).width <= maxW ? [text] : null))
  const twoLines = oneLine ?? tryFit(2, (f) => wrap(atSize(f), text, maxW))
  let result = twoLines
  for (let f = L.NAME_MIN_FIT - 0.025; !result && f > 0.1; f -= 0.025) {
    const lines = wrap(atSize(f), text, maxW)
    if (lines.length <= 2) result = { f, lines }
  }
  const { f, lines } = result ?? { f: 0.1, lines: [text] }
  const size = base * f
  ctx.font = font(L.NAME_WEIGHT, size)
  const widths = lines.map((l) => ctx.measureText(l).width)
  const lh = size * L.NAME_LINE_HEIGHT
  return {
    height: lh * lines.length,
    gapBefore,
    text: { widths, lh, size, weight: L.NAME_WEIGHT, belowFloor: f < L.NAME_MIN_FIT - 1e-6, fit: f, lines: lines.length },
    draw: (y, color) => {
      ctx.font = font(L.NAME_WEIGHT, size)
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      lines.forEach((line, i) => ctx.fillText(line, W / 2, y + lh * (i + 0.5)))
    },
  }
}

/**
 * One line of centered text that never wraps: at most `maxW` wide (the QR area). If it's too wide at its
 * normal size, the font shrinks in small steps down to `minFit`. If it still doesn't fit there, it shrinks
 * exactly as far as needed, so it never overflows; `belowFloor` reports that case.
 */
function lineBlock(ctx: CanvasRenderingContext2D, W: number, text: string, base: number, weight: number, lineHeight: number, maxW: number, minFit: number, gapBefore: number): Block {
  ctx.font = font(weight, base)
  const full = ctx.measureText(text).width
  let size = base
  if (full > maxW) {
    size = 0
    for (let f = 0.975; f >= minFit - 1e-9 && !size; f -= 0.025) {
      ctx.font = font(weight, base * f)
      if (ctx.measureText(text).width <= maxW) size = base * f
    }
    // Below the floor: the exact size that fits (text width scales with font size).
    if (!size) size = base * (maxW / full) * 0.995
  }
  ctx.font = font(weight, size)
  const width = ctx.measureText(text).width
  const lh = size * lineHeight
  return {
    height: lh,
    gapBefore,
    text: { widths: [width], lh, size, weight, belowFloor: size < base * minFit - 1e-6, fit: size / base },
    draw: (y, color) => {
      ctx.font = font(weight, size)
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, W / 2, y + lh / 2)
    },
  }
}

/**
 * Where a line of text actually has ink, measured from pixels: draws it once on a scratch canvas and scans
 * the columns. Browsers report text metrics differently (and canvas letter spacing also adds space after
 * the last letter), so this is the only way to center the visible letters exactly in every browser.
 * Returns the ink's left/right edges relative to the x the text is drawn at with textAlign "center".
 */
function inkSpan(fontString: string, letterSpacing: string, text: string, size: number): { left: number; right: number } {
  const w = Math.ceil(size * (text.length + 4))
  const h = Math.ceil(size * 2)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })
  if (!x) return { left: -size, right: size }
  x.font = fontString
  x.letterSpacing = letterSpacing
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = '#000'
  x.fillText(text, w / 2, h / 2)
  const d = x.getImageData(0, 0, w, h).data
  let min = w
  let max = -1
  for (let col = 0; col < w; col++)
    for (let row = 0; row < h; row++)
      if (d[(row * w + col) * 4 + 3] > 8) {
        min = Math.min(min, col)
        max = Math.max(max, col)
        break
      }
  return max < 0 ? { left: -size, right: size } : { left: min - w / 2, right: max + 1 - w / 2 }
}

/**
 * "LET'S CONNECT!": 800 uppercase, slight letter spacing, sized so its visible letters span exactly the visible QR
 * modules (`modulesWidth`, without the quiet zone): left and right edges line up with the outer edges of the corner
 * squares, and its middle is the QR code's center line. Measured from pixels (see inkSpan), so it's exact in every
 * browser.
 */
function labelBlock(ctx: CanvasRenderingContext2D, W: number, modulesWidth: number, qrCenter: number, gapBefore: number): Block {
  const tracking = (size: number) => `${size * L.LABEL_TRACKING}px`
  let size = W * 0.05
  let ink = inkSpan(font(L.LABEL_WEIGHT, size), tracking(size), L.QR_LABEL, size)
  // Scale to the modules' width; a second pass corrects for rounding in the glyph outlines.
  for (let i = 0; i < 2; i++) {
    size *= modulesWidth / (ink.right - ink.left)
    ink = inkSpan(font(L.LABEL_WEIGHT, size), tracking(size), L.QR_LABEL, size)
  }
  ctx.font = font(L.LABEL_WEIGHT, size)
  ctx.letterSpacing = tracking(size)
  const m = ctx.measureText(L.QR_LABEL)
  ctx.letterSpacing = '0px'
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  // Drawn with textAlign center at x, the ink's middle is at x + (left + right) / 2: put that on the QR code's center.
  const x = qrCenter - (ink.left + ink.right) / 2
  return {
    height,
    gapBefore,
    label: true,
    text: { widths: [ink.right - ink.left], lh: height, size, weight: L.LABEL_WEIGHT },
    ink: { left: x + ink.left, right: x + ink.right, top: 0, bottom: height },
    draw: (y, color) => {
      ctx.font = font(L.LABEL_WEIGHT, size)
      ctx.letterSpacing = tracking(size)
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(L.QR_LABEL, x, y + m.actualBoundingBoxAscent)
      ctx.letterSpacing = '0px'
    },
  }
}

/** Error correction: H (30 % recoverable) when the center mark clears modules, otherwise M. */
const ecLevel = (mark: boolean) => (mark ? 'H' : 'M')

/** True if the mark can go on this link's QR code without covering its center alignment pattern. */
export function markFits(url: string | null): boolean {
  return !url || QRCode.create(url, { errorCorrectionLevel: 'H' }).version <= L.QR_MARK_MAX_VERSION
}

/** Width of the QR area in px (whole-pixel modules, so it can be a little under the target). */
function qrAreaSize(W: number, url: string | null, ratio: number, mark: boolean): number {
  const target = W * ratio
  if (!url) return Math.round(target)
  const n = QRCode.create(url, { errorCorrectionLevel: ecLevel(mark) }).modules.size
  const qz = L.QR_QUIET_ZONE_MODULES
  return Math.max(1, Math.floor(target / (n + qz * 2))) * (n + qz * 2)
}

/** Share of the placeholder's width taken by its dashed box (and so by the label): the inner 80 %. */
const PLACEHOLDER_INNER = 0.8

/**
 * The QR code, drawn straight onto the wallpaper in the text color (DESIGN.md, "Client decision" and "QR code drawing"):
 * rounded data modules, corner squares with a rounded outer ring (square inner edge) and a rounded center. No card,
 * no fill, no border: the quiet zone is plain wallpaper. With the mark, a circle in the center is cleared of modules
 * and the mark (its circle in the module color) sits inside it.
 */
function qrBlock(ctx: CanvasRenderingContext2D, W: number, url: string | null, ratio: number, gapBefore: number, mark: QrMarkImages | null | undefined, dark: () => boolean): Block {
  const qz = L.QR_QUIET_ZONE_MODULES
  const target = W * ratio
  // Whole-pixel modules keep edges sharp.
  const qr = url ? QRCode.create(url, { errorCorrectionLevel: ecLevel(!!mark) }) : null
  const n = qr ? qr.modules.size : 0
  const mod = qr ? Math.max(1, Math.floor(target / (n + qz * 2))) : 0
  const size = qr ? mod * (n + qz * 2) : Math.round(target)
  const visible = qr ? mod * n : Math.round(size * PLACEHOLDER_INNER)

  return {
    height: size,
    gapBefore,
    qr: { size, visible },
    draw: (y, color) => {
      const x0 = Math.round((W - size) / 2)
      const y0 = Math.round(y)
      ctx.fillStyle = color
      ctx.strokeStyle = color
      if (!qr) {
        const inset = (size - visible) / 2
        ctx.lineWidth = Math.max(2, W * 0.004)
        ctx.setLineDash([W * 0.015, W * 0.012])
        roundRectPath(ctx, x0 + inset, y0 + inset, visible, visible, W * 0.02)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.font = font(L.PLACEHOLDER_WEIGHT, W * 0.036)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('Your QR code', W / 2, y0 + size / 2)
        return
      }
      const mx = x0 + qz * mod
      const my = y0 + qz * mod
      const cx = x0 + size / 2
      const cy = y0 + size / 2
      const d = size * L.QR_MARK_DIAMETER

      ctx.save()
      if (mark) {
        // Knockout: everything except the center circle. Nothing is painted inside it.
        ctx.beginPath()
        ctx.rect(x0, y0, size, size)
        ctx.moveTo(cx + d / 2, cy) // a new subpath, so the circle isn't joined to the rectangle by a line
        ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
        ctx.clip('evenodd')
      }
      const inFinder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7)
      // Modules reaching into the cleared circle are left out whole (center within the radius plus half a module), so
      // its edge shows only complete modules, never clipped crescents. The clip above still guarantees the circle itself
      // stays clear where a diagonal corner reaches in.
      const cleared = (r: number, c: number) => !!mark && Math.hypot(mx + (c + 0.5) * mod - cx, my + (r + 0.5) * mod - cy) < d / 2 + mod / 2
      ctx.beginPath()
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
          if (qr.modules.get(r, c) && !inFinder(r, c) && !cleared(r, c)) addRoundRect(ctx, mx + c * mod, my + r * mod, mod, mod, mod * L.QR_MODULE_RADIUS)
      ctx.fill()
      // Corner squares: 7 × 7 ring (rounded outside, square inside) and a 3 × 3 center.
      for (const [r0, c0] of [
        [0, 0],
        [0, n - 7],
        [n - 7, 0],
      ]) {
        const fx = mx + c0 * mod
        const fy = my + r0 * mod
        ctx.beginPath()
        addRoundRect(ctx, fx, fy, 7 * mod, 7 * mod, mod * L.QR_FINDER_RING_RADIUS)
        ctx.rect(fx + mod, fy + mod, 5 * mod, 5 * mod)
        ctx.fill('evenodd')
        ctx.beginPath()
        addRoundRect(ctx, fx + 2 * mod, fy + 2 * mod, 3 * mod, 3 * mod, mod * L.QR_FINDER_CENTER_RADIUS)
        ctx.fill()
      }
      ctx.restore()

      // The mark: its circle takes the module color, the cut-out drawing shows the wallpaper.
      if (mark) {
        const img = dark() ? mark.dark : mark.light
        const s = (d * L.QR_MARK_ICON_FILL) / QR_MARK_CIRCLE_SHARE
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s)
      }
    },
  }
}

/** How much each part of the stack has flexed to fit (1 = as designed). */
export type Fit = { gap: number; lineHeight: number; text: number; qrWidth: number }

/** The content stack: name, title, company, QR code, label. `zone` is the safe zone's height. */
function buildStack(ctx: CanvasRenderingContext2D, W: number, zone: number, input: WallpaperInput, f: Fit, dark: () => boolean) {
  const blocks: Block[] = []
  // Every gap is a multiple of one spacing unit, and all of them compress together.
  // A gap only exists between two present elements: empty fields leave no space behind.
  const gap = (units: number) => (blocks.length ? zone * L.SPACE * units * f.gap : 0)
  const metaLineHeight = L.META_LINE_HEIGHT_MIN + (L.META_LINE_HEIGHT - L.META_LINE_HEIGHT_MIN) * f.lineHeight
  const name = input.name?.trim().toUpperCase()
  const title = input.title?.trim()
  const company = input.company?.trim()
  const t = f.text
  // Never wider than the QR area: title and company are one line each, a long name may wrap to two (see layout.ts).
  const maxW = qrAreaSize(W, input.url, f.qrWidth, !!input.qrMark)
  if (name) blocks.push(nameBlock(ctx, W, name, W * L.NAME_SIZE * t, maxW, 0))
  if (title) blocks.push(lineBlock(ctx, W, title, W * L.META_SIZE * t, L.META_WEIGHT, metaLineHeight, maxW, L.META_MIN_FIT, gap(L.GAP_NAME_TO_META)))
  // Title and company are one paragraph: only line spacing between them.
  if (company) blocks.push(lineBlock(ctx, W, company, W * L.META_SIZE * t, L.META_WEIGHT, metaLineHeight, maxW, L.META_MIN_FIT, title ? 0 : gap(L.GAP_NAME_TO_META)))
  const qr = qrBlock(ctx, W, input.url, f.qrWidth, gap(L.GAP_TO_QR), input.qrMark, dark)
  blocks.push(qr)
  const qrCenter = Math.round((W - qr.height) / 2) + qr.height / 2 // the QR area is drawn at a whole-pixel x
  blocks.push(labelBlock(ctx, W, qr.qr!.visible, qrCenter, zone * L.SPACE * L.GAP_QR_TO_LABEL * f.gap))
  return { blocks, height: blocks.reduce((sum, b) => sum + b.gapBefore + b.height, 0) }
}

/**
 * Fits the stack into the safe zone (see layout.ts): gaps start smaller the more optional fields are
 * filled, then all gaps and the title/company line height compress together, then the text.
 * The QR code keeps its size unless nothing else is left.
 */
function fitStack(ctx: CanvasRenderingContext2D, W: number, zone: number, input: WallpaperInput, dark: () => boolean) {
  const filled = [input.title?.trim(), input.company?.trim()].filter(Boolean).length
  const startGap = L.GAP_BY_FILLED_FIELDS[filled]
  const f: Fit = { gap: startGap, lineHeight: 1, text: 1, qrWidth: L.QR_WIDTH }
  let stack = buildStack(ctx, W, zone, input, f, dark)
  const tooTall = () => stack.height > zone
  const retry = () => (stack = buildStack(ctx, W, zone, input, f, dark))
  for (let k = 0.05; tooTall() && k <= 1 + 1e-9; k += 0.05) {
    f.gap = startGap * (1 - k * (1 - L.GAP_MIN))
    f.lineHeight = Math.max(0, 1 - k)
    retry()
  }
  while (tooTall() && f.text > L.TEXT_MIN_SCALE) {
    f.text = Math.max(L.TEXT_MIN_SCALE, f.text - 0.02)
    retry()
  }
  while (tooTall() && f.qrWidth > L.QR_MIN_WIDTH) {
    f.qrWidth = Math.max(L.QR_MIN_WIDTH, f.qrWidth - 0.01)
    retry()
  }
  return { stack, fit: f }
}

/** Draws the full wallpaper. The canvas must already be sized W × H. */
export function renderWallpaper(ctx: CanvasRenderingContext2D, W: number, H: number, input: WallpaperInput): RenderResult {
  // Long links: leave the mark out rather than cover the code's center alignment pattern.
  const markSkipped = !!input.qrMark && !markFits(input.url)
  if (markSkipped) input = { ...input, qrMark: null }
  // Safe zone on the shortest screen this image may be shown on: the phone crops the top and bottom
  // equally to fill it, so the zones shift inward. For an exact screen size, visible = 1 and crop = 0.
  const visible = Math.min(1, (input.minScreenRatio ?? H / W) / (H / W))
  const crop = (1 - visible) / 2
  const safeTop = H * (crop + L.SAFE_TOP * visible)
  const safeBottom = H * (crop + (1 - L.SAFE_BOTTOM) * visible)
  const margin = H * visible * L.SAFE_MARGIN
  const zoneTop = Math.max(safeTop + margin, H * L.EDGE_MARGIN)
  const zoneBottom = Math.min(safeBottom - margin, H * (1 - L.EDGE_MARGIN))
  const available = zoneBottom - zoneTop

  const bg = parseBackground(input.bg) ?? DEFAULT_BACKGROUND
  ctx.save()
  fillBackground(ctx, W, H, bg)

  // The layout doesn't depend on colors; the mark version is chosen once the colors are known (below).
  let darkModules = false
  const { stack, fit } = fitStack(ctx, W, available, input, () => darkModules)

  // Centered between the clock and the bottom buttons (with the full GAP_TO_QR). Then the text above the QR code moves
  // down, closer to it (GAP_TEXT_TO_QR); the QR code and the label stay where they are. QR code only: nothing moves.
  const centeredTop = zoneTop + Math.max(0, (available - stack.height) / 2)
  const qrIndex = stack.blocks.findIndex((b) => b.qr)
  const textShift = qrIndex > 0 ? available * L.SPACE * (L.GAP_TO_QR - L.GAP_TEXT_TO_QR) * fit.gap : 0
  const placed: { block: Block; y: number }[] = []
  let y = centeredTop
  for (const [i, b] of stack.blocks.entries()) {
    y += b.gapBefore
    placed.push({ block: b, y: i < qrIndex ? y + textShift : y })
    y += b.height
  }
  const contentTop = placed[0].y

  // Colors from the pixels actually behind the content (DESIGN.md §7): every text line and the whole QR area,
  // quiet zone included, decide white or black; the label's own pixels decide lime.
  const step = Math.max(2, Math.round(W / 300))
  const lines = placed.filter((p) => p.block.text)
  const behind = (p: { block: Block; y: number }) => {
    const t = p.block.text!
    const w = Math.max(...t.widths)
    return colorsIn(ctx, W / 2 - w / 2, p.y, w, p.block.height, step)
  }
  const qrPlaced = placed.find((p) => p.block.qr)!
  const qrSize = qrPlaced.block.qr!.size
  const qrX = Math.round((W - qrSize) / 2)
  const qrY = Math.round(qrPlaced.y)
  const qrColors = colorsIn(ctx, qrX, qrY, qrSize, qrSize, step)
  const samples = lines.map((p) => ({ p, colors: behind(p), min: isLargeText(p.block.text!.size, p.block.text!.weight, W) ? 3 : 4.5 }))
  const content = [...samples.filter((s) => !s.p.block.label).flatMap((s) => s.colors), ...qrColors]
  const labelColors = samples.find((s) => s.p.block.label)?.colors ?? content
  const theme = themeFor(content, labelColors)
  darkModules = theme.light

  const colorOf = (p: { block: Block }) => (p.block.label ? theme.label : theme.text)
  const worst = (fg: string, colors: string[]) => Math.min(...colors.map((c) => contrastRatio(fg, c)))
  for (const p of placed) p.block.draw(p.y, colorOf(p))
  ctx.restore()

  const lowest = samples.length ? Math.min(...samples.map((s) => worst(colorOf(s.p), s.colors))) : Infinity
  const label = placed.find((p) => p.block.label)!
  const visibleWidth = qrPlaced.block.qr!.visible
  return {
    overflow: stack.height > available,
    qrRatio: qrSize / W,
    fit,
    textColor: theme.text,
    labelColor: theme.label,
    light: theme.light,
    textContrast: lowest,
    textPasses: samples.every((s) => worst(colorOf(s.p), s.colors) >= s.min),
    qrContrast: worst(theme.text, qrColors),
    markSkipped,
    belowFloor: lines.filter((p) => p.block.text?.belowFloor).map((p) => String(p.block.text!.size)),
    lineFit: lines.filter((p) => !p.block.label).map((p) => p.block.text!.fit ?? 1),
    nameLines: lines.find((p) => p.block.text?.lines)?.block.text?.lines ?? 0,
    qrBox: { x: qrX, y: qrY, size: qrSize, modulesX: qrX + (qrSize - visibleWidth) / 2, modulesWidth: visibleWidth },
    labelInk: { left: label.block.ink!.left, right: label.block.ink!.right, top: label.y, bottom: label.y + label.block.height },
    contentTop,
    contentBottom: y,
    safeTop,
    safeBottom,
  }
}
