import { GLOW_STOPS, GRADIENT_DEFAULT, GRADIENT_GEOMETRY, GRADIENT_STYLE_NAMES, GRADIENT_STYLES, MINDMASH_GRADIENT, WALLPAPER, WALLPAPER_PRESETS, withAlpha, type GlowLayer, type GradientStyle } from '../config/tokens'
import { contrastRatio, normalizeHex } from './contrast'

/**
 * A gradient: one of three styles, a Background color and a Glow color that fades out (see GRADIENT_GEOMETRY). The
 * Mindmash style ignores both colors and always draws MINDMASH_GRADIENT; its saved settings keep the user's colors, so
 * switching back to Top or Bottom restores them.
 */
export type Gradient = { style: GradientStyle; base: string; glow: string }

/**
 * A wallpaper background, stored as a string:
 * - "#RRGGBB": a solid color
 * - "gradient:top:#0E1A27:#5363EE": a gradient (style, Background, Glow)
 */
export type Background = { kind: 'solid'; hex: string } | ({ kind: 'gradient' } & Gradient)

const isStyle = (v: unknown): v is GradientStyle => GRADIENT_STYLES.includes(v as GradientStyle)
/** Styles of earlier versions: a stored background in one of them becomes the default gradient. */
const RETIRED_STYLES = ['corner', 'diagonal']

/** The preselected background, and what any invalid stored value falls back to: the default gradient. */
export const DEFAULT_BACKGROUND: Background = { kind: 'gradient', ...GRADIENT_DEFAULT }

/** The colors in the stored value of the fixed Mindmash gradient (navy and indigo; the lime glow is part of the style). */
const MINDMASH_COLORS = { base: MINDMASH_GRADIENT.base, glow: GRADIENT_DEFAULT.glow }

/** A stored background, or null if invalid. */
export function parseBackground(value: unknown): Background | null {
  if (typeof value !== 'string') return null
  const m = value.match(/^gradient:([a-z]+):(#[0-9a-f]{6}):(#[0-9a-f]{6})$/i)
  if (m) {
    const style = m[1].toLowerCase()
    if (RETIRED_STYLES.includes(style)) return DEFAULT_BACKGROUND
    if (!isStyle(style)) return null
    return style === 'mindmash' ? { kind: 'gradient', style, ...MINDMASH_COLORS } : { kind: 'gradient', style, base: m[2].toUpperCase(), glow: m[3].toUpperCase() }
  }
  const hex = normalizeHex(value)
  return hex ? { kind: 'solid', hex } : null
}

export function backgroundValue(bg: Background): string {
  if (bg.kind === 'solid') return bg.hex
  const { base, glow } = bg.style === 'mindmash' ? MINDMASH_COLORS : bg
  return `gradient:${bg.style}:${base}:${glow}`
}

export const DEFAULT_BG = backgroundValue(DEFAULT_BACKGROUND)

/** Returns a canonical stored value, or null if invalid. */
export function normalizeBackground(value: unknown): string | null {
  const bg = parseBackground(value)
  return bg ? backgroundValue(bg) : null
}

/** The Background row on Step 4: "Gradient, Top", or the preset name (Black, Charcoal, Off-white), or the hex. */
export function backgroundSummary(bg: Background): string {
  if (bg.kind === 'gradient') return `Gradient, ${GRADIENT_STYLE_NAMES[bg.style]}`
  return WALLPAPER_PRESETS.find((p) => p.value === bg.hex)?.name ?? bg.hex
}

/** Saved gradient settings, or null if invalid (then the defaults apply). */
export function parseGradient(value: unknown): Gradient | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  const base = typeof v.base === 'string' ? normalizeHex(v.base) : null
  const glow = typeof v.glow === 'string' ? normalizeHex(v.glow) : null
  return isStyle(v.style) && base && glow ? { style: v.style, base, glow } : null
}

/* ---------- Drawing (one geometry for the canvas and the CSS previews) ---------- */

type Stop = [number, number]

/** The five Glow stops, scaled to a style's peak. */
const stops = (style: GradientStyle): Stop[] => GLOW_STOPS.map(([p, a]) => [p, (a * GRADIENT_GEOMETRY[style].peak) / GLOW_STOPS[0][1]])

const pct = (n: number) => `${+(n * 100).toFixed(2)}%`

/** A gradient as CSS: the Style thumbnails and the Gradient chip. The wallpaper draws exactly the same on canvas. */
export function gradientCss(g: Gradient): string {
  const geo = GRADIENT_GEOMETRY[g.style]
  if (geo.kind === 'layers') {
    // CSS lists the top layer first.
    const css = [...MINDMASH_GRADIENT.layers].reverse().map((l) => `radial-gradient(${pct(l.radiusX)} ${pct(l.radiusY)} at ${pct(l.centerX)} ${pct(l.centerY)}, ${l.stops.map(([p, a]) => `${withAlpha(l.color, a)} ${pct(p)}`).join(', ')})`)
    return [...css, MINDMASH_GRADIENT.base].join(', ')
  }
  const list = stops(g.style)
  if (geo.kind === 'ellipse') {
    const cs = list.map(([p, a]) => `${withAlpha(g.glow, +a.toFixed(4))} ${pct(p)}`).join(', ')
    return `radial-gradient(${pct(geo.radiusX)} ${pct(geo.radiusY)} at ${pct(geo.centerX)} ${pct(geo.centerY)}, ${cs}), ${g.base}`
  }
  const cs = list.map(([p, a]) => `${withAlpha(g.glow, +a.toFixed(4))} ${pct(p * geo.reach)}`).join(', ')
  return `linear-gradient(${geo.direction}deg, ${cs}), ${g.base}`
}

/** The Gradient chip and the Style thumbnails: the wallpaper's own gradient (same shape and strength), so they match it. */
export const swatchCss = (g: Gradient) => gradientCss(g)

/**
 * Random ±1 level per color channel over a region, so smooth dark gradients don't show bands on 8-bit
 * screens. Too small to see as grain. Fixed seed, so the preview and the export are identical.
 */
function dither(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  let x = 0x9e3779b9
  for (let i = 0; i < d.length; i += 4) {
    // xorshift32 random number; two binary digits per channel → -1, 0, 0, +1
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    d[i] += ((x & 3) === 3 ? 1 : 0) - ((x & 3) === 0 ? 1 : 0)
    d[i + 1] += (((x >>> 2) & 3) === 3 ? 1 : 0) - (((x >>> 2) & 3) === 0 ? 1 : 0)
    d[i + 2] += (((x >>> 4) & 3) === 3 ? 1 : 0) - (((x >>> 4) & 3) === 0 ? 1 : 0)
  }
  ctx.putImageData(img, 0, 0)
}

type Ellipse = { radiusX: number; radiusY: number; centerX: number; centerY: number }

/** Elliptical glow, as in CSS (rx ry at cx cy): a circle of radius rx, squashed. */
function fillEllipse(ctx: CanvasRenderingContext2D, W: number, H: number, geo: Ellipse, list: readonly (readonly [number, number])[], color: string): void {
  const rx = geo.radiusX * W
  const ry = geo.radiusY * H
  const cx = geo.centerX * W
  const cy = geo.centerY * H
  const sy = ry / rx
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(1, sy)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  for (const [at, a] of list) g.addColorStop(at, withAlpha(color, a))
  ctx.fillStyle = g
  ctx.fillRect(-cx, -cy / sy, W, H / sy)
  ctx.restore()
}

/** Fills the wallpaper with its background: a solid color, or a gradient at full resolution (dithered). */
export function fillBackground(ctx: CanvasRenderingContext2D, W: number, H: number, bg: Background): void {
  if (bg.kind === 'solid') {
    ctx.fillStyle = bg.hex
    ctx.fillRect(0, 0, W, H)
    return
  }
  const geo = GRADIENT_GEOMETRY[bg.style]
  if (geo.kind === 'layers') {
    // Mindmash: navy, then each glow over it (lime, then indigo on top), as the Welcome screen's CSS layers.
    ctx.fillStyle = MINDMASH_GRADIENT.base
    ctx.fillRect(0, 0, W, H)
    for (const l of MINDMASH_GRADIENT.layers) fillEllipse(ctx, W, H, l, l.stops, l.color)
    dither(ctx, W, H)
    return
  }
  ctx.fillStyle = bg.base
  ctx.fillRect(0, 0, W, H)
  const list = stops(bg.style)
  if (geo.kind === 'ellipse') {
    fillEllipse(ctx, W, H, geo, list, bg.glow)
  } else {
    // Same geometry as a CSS gradient in this direction: through the center, long enough to reach the corners.
    const a = (geo.direction * Math.PI) / 180
    const dx = Math.sin(a)
    const dy = -Math.cos(a)
    const half = (Math.abs(W * dx) + Math.abs(H * dy)) / 2
    const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half)
    for (const [at, al] of list) g.addColorStop(at * geo.reach, withAlpha(bg.glow, al))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  dither(ctx, W, H)
}

/* ---------- The same gradient, computed (first paint and tests, where no canvas is drawn) ---------- */

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb

/** Glow opacity at position t along the fade (0 = strongest, 1 = gone), linear between the stops. */
function glowAlpha(list: readonly (readonly [number, number])[], t: number): number {
  if (t <= 0) return list[0][1]
  for (let i = 1; i < list.length; i++)
    if (t <= list[i][0]) {
      const [p0, a0] = list[i - 1]
      const [p1, a1] = list[i]
      return a0 + ((a1 - a0) * (t - p0)) / (p1 - p0)
    }
  return 0
}

/** The gradient's color at a point, as floats 0–255 (the Glow over the Background, as fillBackground draws it). */
const ellipseT = (geo: Ellipse, x: number, y: number, W: number, H: number) => Math.hypot((x - geo.centerX * W) / (geo.radiusX * W), (y - geo.centerY * H) / (geo.radiusY * H))
const over = (under: Rgb, color: Rgb, a: number): Rgb => [0, 1, 2].map((i) => under[i] + (color[i] - under[i]) * a) as Rgb

export function gradientAt(g: Gradient, x: number, y: number, W: number, H: number): Rgb {
  const geo = GRADIENT_GEOMETRY[g.style]
  if (geo.kind === 'layers')
    return MINDMASH_GRADIENT.layers.reduce<Rgb>((under, l: GlowLayer) => over(under, rgb(l.color), glowAlpha(l.stops, ellipseT(l, x, y, W, H))), rgb(MINDMASH_GRADIENT.base))
  let t: number
  if (geo.kind === 'ellipse') {
    t = ellipseT(geo, x, y, W, H)
  } else {
    const a = (geo.direction * Math.PI) / 180
    const dx = Math.sin(a)
    const dy = -Math.cos(a)
    const half = (Math.abs(W * dx) + Math.abs(H * dy)) / 2
    t = ((x - W / 2) * dx + (y - H / 2) * dy + half) / (2 * half) / geo.reach
  }
  return over(rgb(g.base), rgb(g.glow), glowAlpha(stops(g.style), t))
}

/* ---------- Text, QR and label colors ---------- */

export type WallpaperTheme = {
  /** Name, title, company and the QR modules. */
  text: string
  /** "LET'S CONNECT!" */
  label: string
  /** Light background: black text and modules. */
  light: boolean
  /** Lowest contrast of the chosen text/QR color against the colors behind the content. */
  contrast: number
}

const worst = (fg: string, behind: string[]) => Math.min(...behind.map((c) => contrastRatio(fg, c)))

/**
 * Colors on a background (DESIGN.md §7, "Text, card and label colors"), from the colors actually behind the content:
 * - Text and QR modules: white or black, whichever has the higher WORST-case contrast against `content`
 *   (the pixels behind the text lines and the whole QR area including its quiet zone).
 * - "LET'S CONNECT!": lime if lime reaches 4.5:1 against every pixel behind it (`label`), otherwise the text color.
 */
export function themeFor(content: string[], label: string[] = content): WallpaperTheme {
  const white = worst(WALLPAPER.textLight, content)
  const black = worst(WALLPAPER.textDark, content)
  const text = white >= black ? WALLPAPER.textLight : WALLPAPER.textDark
  return {
    text,
    label: worst(WALLPAPER.label, label) >= 4.5 ? WALLPAPER.label : text,
    light: text === WALLPAPER.textDark,
    contrast: Math.max(white, black),
  }
}

/**
 * Where the content sits, before anything is drawn: the middle column of the safe zone (fractions of the wallpaper's
 * width and height). Only for the first paint and for tests; the renderer measures the pixels behind the real content.
 */
export const CONTENT_AREA = { x: 0.2, y: 0.35, w: 0.6, h: 0.5 }

/** Distinct colors of the gradient inside an area (fractions of W and H), on a grid of (cells + 1)². */
export function gradientColorsIn(g: Gradient, area = CONTENT_AREA, W = 1179, H = 2556, cells = 40): string[] {
  const seen = new Set<string>()
  for (let i = 0; i <= cells; i++)
    for (let j = 0; j <= cells; j++) seen.add(toHex(gradientAt(g, (area.x + (area.w * i) / cells) * W, (area.y + (area.h * j) / cells) * H, W, H).map(Math.round)))
  return [...seen]
}

/** Theme for a background without a drawn canvas (first paint, tests). */
export function wallpaperTheme(bg: Background): WallpaperTheme {
  return themeFor(bg.kind === 'solid' ? [bg.hex] : gradientColorsIn(bg))
}

const toHex = (rgb: ArrayLike<number>) => '#' + [0, 1, 2].map((i) => rgb[i].toString(16).padStart(2, '0')).join('').toUpperCase()

/** Distinct drawn colors inside a rectangle of the canvas, on a grid about every `step` px. */
export function colorsIn(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, step: number): string[] {
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const bw = Math.min(ctx.canvas.width - x0, Math.ceil(w))
  const bh = Math.min(ctx.canvas.height - y0, Math.ceil(h))
  if (bw <= 0 || bh <= 0) return []
  const d = ctx.getImageData(x0, y0, bw, bh).data
  const seen = new Set<string>()
  for (let yy = 0; yy < bh; yy += step)
    for (let xx = 0; xx < bw; xx += step) {
      const i = (yy * bw + xx) * 4
      seen.add(toHex([d[i], d[i + 1], d[i + 2]]))
    }
  return [...seen]
}
