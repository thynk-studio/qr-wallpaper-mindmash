/**
 * The enlarged preview on Step 2 (PreviewDialog): its history entry, keys and size, kept free of React so they can be
 * tested. Opening pushes one history entry on top of Step 2 (same URL), so the browser Back closes the dialog instead of
 * leaving the step. Every other way to close (Close button, scrim, Escape) goes back through that same entry.
 */

/** Marks the history entry the open dialog added. */
export const DIALOG_STATE_KEY = 'previewOpen'

type Focusable = { focus: (o?: FocusOptions) => void }
type WindowLike = Pick<Window, 'addEventListener' | 'removeEventListener'> & { history: Pick<History, 'state' | 'pushState' | 'back'> }

export const isDialogEntry = (state: unknown) => !!state && typeof state === 'object' && (state as Record<string, unknown>)[DIALOG_STATE_KEY] === true

/** The next element for Tab (or Shift+Tab) inside the dialog, wrapping at both ends. */
export function nextFocus<T>(items: T[], active: T | null, back: boolean): T | null {
  if (!items.length) return null
  const i = active === null ? -1 : items.indexOf(active)
  if (i < 0) return back ? items[items.length - 1] : items[0]
  return items[(i + (back ? -1 : 1) + items.length) % items.length]
}

/**
 * Opens the dialog's history entry and listens for Back and Escape. `close()` (button, scrim, Escape) goes back one
 * entry; the popstate that follows (or a Back from the browser) calls `onClosed` once. `dispose()` removes the listeners
 * without touching history (the component unmounted for another reason). Returning focus is the component's job: it can
 * only happen once the app behind is no longer inert.
 */
export function bindDialog({ win, onClosed, focusables }: { win: WindowLike; onClosed: () => void; focusables: () => (Focusable & EventTarget)[] }) {
  let open = true
  const prev = win.history.state
  // One entry only, also when React runs the effect twice in development (the entry is still there).
  if (!isDialogEntry(prev)) win.history.pushState({ ...(prev && typeof prev === 'object' ? prev : {}), [DIALOG_STATE_KEY]: true }, '')

  const finish = () => {
    if (!open) return
    open = false
    dispose()
    onClosed()
  }
  const close = () => {
    if (open) win.history.back()
  }
  const onPop = () => {
    if (!isDialogEntry(win.history.state)) finish()
  }
  const onKey = (e: Event) => {
    const k = e as KeyboardEvent
    if (k.key === 'Escape') {
      k.preventDefault()
      close()
    } else if (k.key === 'Tab') {
      // Keep focus inside the dialog.
      const items = focusables()
      const active = (typeof document !== 'undefined' ? document.activeElement : null) as (Focusable & EventTarget) | null
      const next = nextFocus(items, items.includes(active as Focusable & EventTarget) ? active : null, k.shiftKey)
      if (next) {
        k.preventDefault()
        next.focus()
      }
    }
  }
  const dispose = () => {
    win.removeEventListener('popstate', onPop)
    win.removeEventListener('keydown', onKey)
  }
  win.addEventListener('popstate', onPop)
  win.addEventListener('keydown', onKey)
  return { close, dispose, isOpen: () => open }
}

/**
 * Width of the enlarged phone preview in CSS px: min(88 % of the width, 420 px), and no taller than 78 % of the visible
 * height (the visual viewport, not 100vh), keeping the wallpaper's shape.
 */
export const dialogPreviewWidth = (viewportWidth: number, visibleHeight: number, aspect: number) =>
  Math.floor(Math.min(viewportWidth * 0.88, 420, visibleHeight * 0.78 * aspect))
