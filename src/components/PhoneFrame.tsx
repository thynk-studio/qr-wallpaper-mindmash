import { useEffect, useRef } from 'react'
import { SAFE_BOTTOM, SAFE_TOP } from '../config/layout'
import { PREVIEW, SYSTEM_FONT } from '../config/tokens'

type Props = {
  /** Full-resolution wallpaper canvas to copy from. */
  source: HTMLCanvasElement | null
  /** Changes whenever the source was redrawn. */
  version: number
  /** Wallpaper size in px (decides the preview's shape). */
  width: number
  height: number
  /** Preview width in CSS px. */
  displayWidth: number
  /** Text color on the wallpaper; the lock screen overlay uses it too. */
  textColor: string
  /** Light wallpaper (lime, light custom colors and gradients): darker guides and buttons. */
  light: boolean
  /** Date, clock and lock screen buttons on top. */
  overlay?: boolean
  /** Dashed lines where the clock and the bottom buttons begin. */
  guides?: boolean
  radius?: number
  ring?: boolean
  description: string
}

/** Previews never need more pixels than this (sharp on a 3× screen). */
const PREVIEW_MAX_WIDTH = 720

const today = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' })

/**
 * The wallpaper as a small phone screen (rounded, thin ring). The image is the export scaled
 * down as a whole, so the preview always matches the saved file. Sizes of the overlay are in em, where
 * 1em = 16 px on a 390 px wide phone, as in the mockup.
 */
export function PhoneFrame({ source, version, width, height, displayWidth, textColor, light, overlay = false, guides = false, radius = 12, ring = true, description }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pw = Math.min(width, PREVIEW_MAX_WIDTH)
  const ph = Math.round((pw * height) / width)

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !source || !source.width) return
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, pw, ph)
  }, [source, version, pw, ph])

  const guide = light ? PREVIEW.guideOnLight : PREVIEW.guideOnDark
  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: displayWidth,
        height: (displayWidth * height) / width,
        borderRadius: radius,
        boxShadow: ring ? `0 0 0 1px ${PREVIEW.ring}` : undefined,
        fontSize: (displayWidth / 390) * 16,
      }}
    >
      <canvas ref={ref} width={pw} height={ph} role="img" aria-label={description} className="block h-full w-full" />
      {overlay && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none" style={{ color: textColor, fontFamily: SYSTEM_FONT }}>
          <div className="absolute top-[9%] w-full text-center text-[1.15em] font-semibold opacity-90">{today}</div>
          <div className="absolute top-[11%] w-full text-center text-[6.4em] leading-none font-bold tracking-[-0.02em] opacity-80">9:41</div>
          {guides && (
            <>
              <div className="absolute inset-x-0 border-t border-dashed" style={{ top: `${SAFE_TOP * 100}%`, borderColor: guide }} />
              <div className="absolute inset-x-0 border-t border-dashed" style={{ top: `${(1 - SAFE_BOTTOM) * 100}%`, borderColor: guide }} />
            </>
          )}
          <div className="absolute inset-x-[12%] bottom-[4.5%] flex justify-between">
            {[0, 1].map((i) => (
              <span
                key={i}
                className="block size-[3.1em] rounded-full border"
                style={{ background: light ? PREVIEW.buttonOnLight : PREVIEW.buttonOnDark, borderColor: light ? PREVIEW.buttonEdgeOnLight : PREVIEW.buttonEdgeOnDark }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
