import { useCallback, useEffect, useRef, useState } from 'react'
import { QR_LABEL } from '../config/layout'
import { RENDER_FONTS, renderWallpaper, type RenderResult, type WallpaperInput } from '../lib/renderWallpaper'
import { canvasToPngFile } from '../lib/share'

/**
 * Renders the wallpaper once, at full export resolution, into a canvas that isn't on screen.
 * Previews copy from it (`version` changes after every render), and saving exports it,
 * so the previews always match the saved image exactly.
 */
export function useWallpaper(W: number, H: number, input: WallpaperInput, fileName: string) {
  // Created once; never shown on screen.
  const [canvas] = useState(() => document.createElement('canvas'))
  const cachedFile = useRef<File | null>(null)
  const [result, setResult] = useState<RenderResult | null>(null)
  const [version, setVersion] = useState(0)

  const { url, name, title, company, bg, qrMark, minScreenRatio } = input
  useEffect(() => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    cachedFile.current = null
    let cancelled = false
    let timer: number | undefined
    const text = [name, title, company, QR_LABEL, 'Your QR code'].join(' ')
    Promise.all(RENDER_FONTS.map((f) => document.fonts.load(f, text)))
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return
        canvas.width = W
        canvas.height = H
        setResult(renderWallpaper(ctx, W, H, { url, name, title, company, bg, qrMark, minScreenRatio }))
        setVersion((v) => v + 1)
        // Pre-build the PNG so iOS can open the share sheet directly inside the tap.
        if (url) {
          timer = window.setTimeout(() => {
            canvasToPngFile(canvas, fileName)
              .then((f) => (cachedFile.current = f))
              .catch(() => (cachedFile.current = null))
          }, 400)
        }
      })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [canvas, W, H, url, name, title, company, bg, qrMark, minScreenRatio, fileName])

  const getFile = useCallback(async () => cachedFile.current ?? canvasToPngFile(canvas, fileName), [canvas, fileName])

  return { canvas, version, result, getFile }
}
