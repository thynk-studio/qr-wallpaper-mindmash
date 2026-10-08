import { useEffect, useRef } from 'react'

type Props = {
  /** Full-resolution wallpaper canvas to copy from. */
  source: HTMLCanvasElement | null
  /** Changes whenever the source was redrawn. */
  version: number
  /** Area of the wallpaper to show, in wallpaper px: the content block plus a small margin. */
  crop: { x: number; y: number; w: number; h: number } | null
  description: string
  /** Tallest the card may be, in CSS px; it then scales down as a whole (width follows the shape). */
  maxHeight?: number
  /** With the thin border (default). Without: a plain rounded tile (the QR code on Step 1). */
  framed?: boolean
}

/** Enough pixels for a sharp preview up to ~440 CSS px wide on a 3× screen. */
const MAX_PIXEL_WIDTH = 1320

/**
 * Mid-flow preview (About you): only the content block, cropped from the real wallpaper and scaled to the
 * full width of the form, in a thin card. No phone frame and no empty clock/button areas, so the name, QR
 * card and label are large enough to read. The Save screen keeps the full phone preview.
 */
export function ContentPreview({ source, version, crop, description, maxHeight, framed = true }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pw = crop ? Math.min(Math.round(crop.w), MAX_PIXEL_WIDTH) : 1
  const ph = crop ? Math.round((pw * crop.h) / crop.w) : 1

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !source || !source.width || !crop) return
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, pw, ph)
  }, [source, version, crop, pw, ph])

  return (
    <div
      className={`mx-auto max-w-full overflow-hidden rounded-card ${framed ? 'border border-line' : ''}`}
      style={{ aspectRatio: crop ? `${crop.w} / ${crop.h}` : '4 / 5', width: maxHeight ? (maxHeight * (crop ? crop.w / crop.h : 0.8)) : '100%' }}
    >
      <canvas ref={ref} width={pw} height={ph} role="img" aria-label={description} className="block h-full w-full" />
    </div>
  )
}
