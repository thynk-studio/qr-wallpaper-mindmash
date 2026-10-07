import { useEffect } from 'react'

/**
 * Keeps the app exactly as tall as the visible area. When the on-screen keyboard opens
 * (iOS Safari doesn't shrink the page for it), the bottom bar moves up above the keyboard,
 * and the focused field is scrolled into view.
 *
 * Writes --app-h and --app-top on <html>; the app shell uses them for its height/position.
 */
export function useKeyboardViewport() {
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement
    const update = () => {
      root.style.setProperty('--app-h', `${Math.round(vv ? vv.height : window.innerHeight)}px`)
      root.style.setProperty('--app-top', `${Math.round(vv ? vv.offsetTop : 0)}px`)
    }
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null
      if (!el?.matches?.('input, textarea, select')) return
      // Wait for the keyboard animation, then bring the field into view.
      window.setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 300)
    }
    update()
    vv?.addEventListener('resize', update)
    vv?.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    document.addEventListener('focusin', onFocus)
    return () => {
      vv?.removeEventListener('resize', update)
      vv?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      document.removeEventListener('focusin', onFocus)
    }
  }, [])
}
