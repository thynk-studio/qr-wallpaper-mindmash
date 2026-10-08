import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BRAND } from '../config/tokens'
import { bindDialog, dialogPreviewWidth } from '../lib/previewDialog'
import { focusRing } from './styles'

type Props = {
  /** The Step 4 phone preview at a given width in CSS px. */
  preview: (width: number) => ReactNode
  /** Wallpaper width / height. */
  aspect: number
  /** Called once the dialog has closed (by Close, the scrim, Escape or the browser Back). */
  onClosed: () => void
  /** Gets focus back on close: the small preview that opened it (a tap does not focus a button on iOS). */
  returnTo: HTMLElement | null
}

/** The scrim: navy at 72 %. */
const SCRIM = `rgba(${[1, 3, 5].map((i) => parseInt(BRAND.navy.slice(i, i + 2), 16)).join(', ')}, 0.72)`

const measure = () => ({ w: document.documentElement.clientWidth, h: window.visualViewport?.height ?? window.innerHeight })

/**
 * Step 2's enlarged preview: a modal dialog with the same phone preview as Step 4 (clock, date and buttons), as large as
 * fits. It sits on the visual viewport with the safe-area insets (Safari's bars, the notch). While open, the app behind
 * it is inert and its scroll area cannot scroll; both come back on close, and focus returns to the small preview.
 */
export function PreviewDialog({ preview, aspect, onClosed, returnTo }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const ctl = useRef<ReturnType<typeof bindDialog> | null>(null)
  const [size, setSize] = useState(measure)

  useEffect(() => {
    const c = bindDialog({
      win: window,
      onClosed,
      focusables: () => [...(dialogRef.current?.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])') ?? [])],
    })
    ctl.current = c
    // The app behind: inert (no focus, no screen reader), and its scroll area locked.
    const root = document.getElementById('root')
    const main = document.querySelector('main')
    const overflow = main?.style.overflow ?? ''
    root?.setAttribute('inert', '')
    if (main) main.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) dialogRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' })
    const onResize = () => setSize(measure())
    window.visualViewport?.addEventListener('resize', onResize)
    window.addEventListener('resize', onResize)
    return () => {
      c.dispose()
      root?.removeAttribute('inert')
      if (main) main.style.overflow = overflow
      if (!c.isOpen()) returnTo?.focus({ preventScroll: true })
      window.visualViewport?.removeEventListener('resize', onResize)
      window.removeEventListener('resize', onResize)
    }
  }, [onClosed, returnTo])

  const width = dialogPreviewWidth(size.w, size.h, aspect)
  return createPortal(
    <div
      className="fixed inset-x-0 z-50 flex items-center justify-center px-[max(16px,env(safe-area-inset-left),env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]"
      style={{ top: 'var(--app-top, 0px)', height: 'var(--app-h, 100dvh)', background: SCRIM }}
      // A tap on the scrim (outside the dialog) closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) ctl.current?.close()
      }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Preview" className="flex flex-col items-end gap-2">
        <button
          ref={closeRef}
          type="button"
          aria-label="Close preview"
          onClick={() => ctl.current?.close()}
          className={`grid size-11 place-items-center rounded-full bg-page text-ink ${focusRing}`}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
        {preview(width)}
      </div>
    </div>,
    document.body,
  )
}
