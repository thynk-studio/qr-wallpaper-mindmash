/**
 * The on-screen keyboard (Step 2 only uses it): there is no API that says "the keyboard is open", so it is inferred
 * from the visible area. Open = a text field has focus and the visual viewport is below KEYBOARD_RATIO of the full
 * height (the tallest layout height seen at this width: iOS keeps the layout height, Android with
 * interactive-widget=resizes-content shrinks it, so the full height is remembered instead of read).
 */
export const KEYBOARD_RATIO = 0.75

/** Fields that bring up the keyboard: text-like inputs and textareas. */
export function isTextField(el: Element | null): boolean {
  if (!el) return false
  if (el.tagName === 'TEXTAREA') return true
  if (el.tagName !== 'INPUT') return false
  return !['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'].includes((el as HTMLInputElement).type)
}

export const isKeyboardOpen = (viewportHeight: number, fullHeight: number, fieldFocused: boolean) =>
  fieldFocused && fullHeight > 0 && viewportHeight < fullHeight * KEYBOARD_RATIO

/** Compact mode (header, title, bottom bar and preview hidden): only on Step 2, only while the keyboard is open. */
export const isCompact = (step: number, done: boolean, keyboardOpen: boolean) => keyboardOpen && step === 2 && !done

/** Step 2: Enter moves to the next field; on the last one (null) it closes the keyboard. */
export const NEXT_FIELD: Record<string, string | null> = { 'f-name': 'f-title', 'f-title': 'f-company', 'f-company': null }

type EnterEvent = {
  key: string
  currentTarget: { id: string; blur: () => void }
  preventDefault: () => void
  nativeEvent?: { isComposing?: boolean }
}

/** Enter in a Step 2 field: focus the next one, or blur the last one (which closes the keyboard). Never submits. */
export function handleFieldEnter(e: EnterEvent, byId: (id: string) => { focus: (o?: FocusOptions) => void } | null): void {
  if (e.key !== 'Enter' || e.nativeEvent?.isComposing) return
  e.preventDefault()
  const next = NEXT_FIELD[e.currentTarget.id]
  if (next) byId(next)?.focus({ preventScroll: true })
  else e.currentTarget.blur()
}
