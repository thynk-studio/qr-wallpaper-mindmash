export function canvasToPngFile(canvas: HTMLCanvasElement, fileName: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('export'))
      resolve(new File([blob], fileName, { type: 'image/png' }))
    }, 'image/png')
  })
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export type SaveOutcome = 'shared' | 'downloaded' | 'cancelled'

/**
 * On phones, opens the share sheet so iOS/Android offer "Save Image".
 * Falls back to a normal download.
 */
export async function saveImage(file: File, preferShare: boolean): Promise<SaveOutcome> {
  if (preferShare && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (err) {
      // Note: iOS may report AbortError even after the image was saved from the share sheet, so 'cancelled' does not
      // reliably mean "not saved". The app still moves on and offers "Save again" (see viewAfterSave in flow.ts).
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
      // e.g. NotAllowedError: fall through to download.
    }
  }
  downloadFile(file)
  return 'downloaded'
}
