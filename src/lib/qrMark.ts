import darkSvg from '../../assets/mindmash-mark.svg?raw'
import lightSvg from '../../assets/mindmash-mark-light.svg?raw'

const toSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/**
 * The Mindmash mark for the center of the QR code: a circle with the line drawing cut out of it, so the drawing shows
 * the wallpaper. The circle takes the module color (DESIGN.md §7): the navy-circle mark with black modules, the
 * white-circle mark with white modules. The SVGs have an explicit size, so every browser draws them round.
 */
export const QR_MARK_SRC = { dark: toSrc(darkSvg), light: toSrc(lightSvg) } as const

/**
 * Share of the SVG's width taken by the mark's circle (r 117.34 in a 255.12 viewBox), so the circle itself, not the
 * image box, fills QR_MARK_ICON_FILL of the cleared circle.
 */
export const QR_MARK_CIRCLE_SHARE = (2 * 117.34) / 255.12
