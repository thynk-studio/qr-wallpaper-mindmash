import { describe, expect, it, vi } from 'vitest'
import { handleFieldEnter, isCompact, isKeyboardOpen, isTextField, NEXT_FIELD } from './keyboard'

describe('keyboard detection', () => {
  // Simulated keyboard: the visible height shrinks to 55 % of the full height while a field has focus.
  it('is open when the visible height drops below 75 % while a text field has focus', () => {
    expect(isKeyboardOpen(844 * 0.55, 844, true)).toBe(true)
    expect(isKeyboardOpen(844 * 0.74, 844, true)).toBe(true)
  })

  it('is closed at full height, just above 75 %, or without a focused field', () => {
    expect(isKeyboardOpen(844, 844, true)).toBe(false)
    expect(isKeyboardOpen(844 * 0.76, 844, true)).toBe(false)
    expect(isKeyboardOpen(844 * 0.55, 844, false)).toBe(false)
  })

  it('counts text inputs and textareas as fields, not switches, checkboxes or buttons', () => {
    const el = (tagName: string, type = 'text') => ({ tagName, type }) as unknown as Element
    expect(isTextField(el('INPUT'))).toBe(true)
    expect(isTextField(el('INPUT', 'email'))).toBe(true)
    expect(isTextField(el('TEXTAREA'))).toBe(true)
    expect(isTextField(el('INPUT', 'checkbox'))).toBe(false)
    expect(isTextField(el('INPUT', 'file'))).toBe(false)
    expect(isTextField(el('BUTTON'))).toBe(false)
    expect(isTextField(null)).toBe(false)
  })
})

describe('compact mode', () => {
  it('only on Step 2, only while the keyboard is open', () => {
    expect(isCompact(2, false, true)).toBe(true)
    expect(isCompact(2, false, false)).toBe(false)
  })

  it('stays off on Welcome, Steps 1, 3 and 4 and the Saved screen, also with the keyboard open', () => {
    for (const step of [0, 1, 3, 4]) expect(isCompact(step, false, true)).toBe(false)
    expect(isCompact(2, true, true)).toBe(false)
  })
})

describe('Enter in the Step 2 fields', () => {
  const press = (id: string, key = 'Enter', isComposing = false) => {
    const blur = vi.fn()
    const preventDefault = vi.fn()
    const focus = vi.fn()
    const byId = vi.fn(() => ({ focus }))
    handleFieldEnter({ key, currentTarget: { id, blur }, preventDefault, nativeEvent: { isComposing } }, byId)
    return { blur, preventDefault, focus, byId }
  }

  it('Name moves to Job title, Job title to Company, without submitting', () => {
    expect(NEXT_FIELD).toEqual({ 'f-name': 'f-title', 'f-title': 'f-company', 'f-company': null })
    const name = press('f-name')
    expect(name.byId).toHaveBeenCalledWith('f-title')
    expect(name.focus).toHaveBeenCalledWith({ preventScroll: true })
    expect(name.preventDefault).toHaveBeenCalled()
    expect(name.blur).not.toHaveBeenCalled()
    expect(press('f-title').byId).toHaveBeenCalledWith('f-company')
  })

  it('Company blurs the field (closes the keyboard)', () => {
    const company = press('f-company')
    expect(company.blur).toHaveBeenCalled()
    expect(company.byId).not.toHaveBeenCalled()
    expect(company.preventDefault).toHaveBeenCalled()
  })

  it('ignores other keys and Enter while composing (IME)', () => {
    for (const r of [press('f-name', 'a'), press('f-name', 'Enter', true)]) {
      expect(r.preventDefault).not.toHaveBeenCalled()
      expect(r.byId).not.toHaveBeenCalled()
      expect(r.blur).not.toHaveBeenCalled()
    }
  })
})
