import jsQR from 'jsqr'

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('load'))
    }
    img.src = url
  })
}

/**
 * Reads a QR code from an image file. Returns the decoded text, or null.
 * Tries a few scales because jsQR can miss codes in very large or tiny images.
 */
export async function decodeQrFromFile(file: File): Promise<string | null> {
  const img = await loadImage(file)
  const w0 = img.naturalWidth || 1000
  const h0 = img.naturalHeight || 1000
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  for (const maxSide of [1200, 800, 1800, 500]) {
    const scale = Math.min(1, maxSide / Math.max(w0, h0))
    const w = Math.max(1, Math.round(w0 * scale))
    const h = Math.max(1, Math.round(h0 * scale))
    canvas.width = w
    canvas.height = h
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h)
    const result = jsQR(data.data, w, h, { inversionAttempts: 'attemptBoth' })
    if (result?.data) return result.data
  }
  return null
}
