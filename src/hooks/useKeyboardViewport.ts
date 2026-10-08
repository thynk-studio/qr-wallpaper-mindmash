import { useEffect, useState } from 'react'
import { isKeyboardOpen, isTextField } from '../lib/keyboard'

/**
 * Keeps the app exactly as tall as the visible area. When the on-screen keyboard opens
 * (iOS Safari doesn't shrink the page for it), the bottom bar moves up above the keyboard,
 * and the focused field is scrolled into view (except inside [data-keyboard-scroll="own"], which scrolls itself).
 *
 * Writes --app-h and --app-top on <html>; the app shell uses them for its height/position.
 * Returns whether the keyboard is open (see lib/keyboard.ts).
 */
export function useKeyboardViewport(): boolean {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement
    // The full height at this width (Android shrinks the layout height with the keyboard, so it is remembered).
    let full = { width: window.innerWidth, height: window.innerHeight }
    let fieldFocused = isTextField(document.activeElement)
    const update = () => {
      const h = vv ? vv.height : window.innerHeight
      root.style.setProperty('--app-h', `${Math.round(h)}px`)
      root.style.setProperty('--app-top', `${Math.round(vv ? vv.offsetTop : 0)}px`)
      // Without a focused field the keyboard is down: the layout height is the full height. With one, only grow it.
      if (window.innerWidth !== full.width || !fieldFocused) full = { width: window.innerWidth, height: window.innerHeight }
      else full.height = Math.max(full.height, window.innerHeight)
      setOpen(isKeyboardOpen(h, full.height, fieldFocused))
    }
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null
      fieldFocused = isTextField(el)
      update()
      if (!el?.matches?.('input, textarea, select') || el.closest('[data-keyboard-scroll="own"]')) return
      // Wait for the keyboard animation, then bring the field into view.
      window.setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 300)
    }
    const onBlur = (e: FocusEvent) => {
      // Moving from one field to the next keeps the keyboard up: no change.
      if (isTextField(e.relatedTarget as Element | null)) return
      fieldFocused = false
      update()
    }
    update()
    vv?.addEventListener('resize', update)
    vv?.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', onBlur)
    return () => {
      vv?.removeEventListener('resize', update)
      vv?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
    }
  }, [])
  return open
}
