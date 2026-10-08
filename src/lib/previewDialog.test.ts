import { describe, expect, it, vi } from 'vitest'
import { bindDialog, dialogPreviewWidth, isDialogEntry, nextFocus } from './previewDialog'

/** A window with a working history stack: pushState adds an entry, back() pops it and fires popstate. */
function fakeWindow(initial: unknown = { step: 2, idx: 2 }) {
  const target = new EventTarget()
  const stack: unknown[] = [initial]
  let pos = 0
  const history = {
    get state() {
      return stack[pos]
    },
    pushState(s: unknown) {
      stack.splice(pos + 1)
      stack.push(s)
      pos++
    },
    back() {
      if (pos > 0) pos--
      target.dispatchEvent(new Event('popstate'))
    },
  }
  return { win: { history, addEventListener: target.addEventListener.bind(target), removeEventListener: target.removeEventListener.bind(target) }, target, stack: () => stack.slice(0, pos + 1) }
}
const key = (k: string, shiftKey = false) => Object.assign(new Event('keydown', { cancelable: true }), { key: k, shiftKey })

function open(initial?: unknown) {
  const w = fakeWindow(initial)
  const onClosed = vi.fn()
  const ctl = bindDialog({ win: w.win as never, onClosed, focusables: () => [] })
  return { ...w, onClosed, ctl }
}

describe('enlarged preview: history, closing and focus', () => {
  it('opening adds one history entry on top of Step 2 (same view, marked)', () => {
    const { stack } = open()
    expect(stack()).toEqual([{ step: 2, idx: 2 }, { step: 2, idx: 2, previewOpen: true }])
    expect(isDialogEntry(stack()[1])).toBe(true)
  })

  it('Close button (and the scrim, which calls the same close) goes back one entry and closes once', () => {
    const { ctl, onClosed, stack } = open()
    ctl.close()
    expect(stack()).toEqual([{ step: 2, idx: 2 }])
    expect(onClosed).toHaveBeenCalledTimes(1)
    expect(ctl.isOpen()).toBe(false)
    ctl.close()
    expect(stack()).toEqual([{ step: 2, idx: 2 }])
    expect(onClosed).toHaveBeenCalledTimes(1)
  })

  it('Escape closes it the same way', () => {
    const { target, onClosed, stack } = open()
    const e = key('Escape')
    target.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(true)
    expect(onClosed).toHaveBeenCalledTimes(1)
    expect(stack()).toEqual([{ step: 2, idx: 2 }])
  })

  it('the browser Back closes it and stays on Step 2', () => {
    const { win, onClosed, stack } = open()
    win.history.back()
    expect(onClosed).toHaveBeenCalledTimes(1)
    expect(stack()).toEqual([{ step: 2, idx: 2 }])
  })

  it('a second open while the entry is still there (React development double effect) adds no second entry', () => {
    const { win, ctl, stack } = open()
    ctl.dispose()
    bindDialog({ win: win as never, onClosed: () => {}, focusables: () => [] })
    expect(stack()).toHaveLength(2)
  })

  it('dispose (unmount) removes the listeners without touching history', () => {
    const { target, ctl, onClosed, stack } = open()
    ctl.dispose()
    target.dispatchEvent(key('Escape'))
    expect(onClosed).not.toHaveBeenCalled()
    expect(stack()).toHaveLength(2)
  })
})

describe('enlarged preview: focus trap and size', () => {
  it('Tab and Shift+Tab wrap inside the dialog', () => {
    const items = ['close', 'other']
    expect(nextFocus(items, 'close', false)).toBe('other')
    expect(nextFocus(items, 'other', false)).toBe('close')
    expect(nextFocus(items, 'close', true)).toBe('other')
    expect(nextFocus(items, null, false)).toBe('close')
    expect(nextFocus(['close'], 'close', false)).toBe('close')
  })

  it('min(88 % of the width, 420 px), and at most 78 % of the visible height', () => {
    const aspect = 1179 / 2556
    expect(dialogPreviewWidth(390, 844, aspect)).toBe(Math.floor(844 * 0.78 * aspect))
    expect(dialogPreviewWidth(1280, 2000, aspect)).toBe(420)
    expect(dialogPreviewWidth(320, 2000, aspect)).toBe(281)
  })
})
