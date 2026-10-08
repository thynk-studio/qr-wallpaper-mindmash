import { afterEach, describe, expect, it, vi } from 'vitest'
import { viewAfterSave } from './flow'
import { saveImage } from './share'

const file = new File([new Uint8Array([1])], 'mindmash-wallpaper.png', { type: 'image/png' })

/** A phone-like browser: share sheet support as given, and a download link we can watch. */
function browser(share?: () => Promise<void>) {
  const click = vi.fn()
  vi.stubGlobal('navigator', share ? { canShare: () => true, share } : {})
  vi.stubGlobal('document', { createElement: () => ({ click, remove: () => {} }), body: { appendChild: () => {} } })
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
  return { downloaded: click }
}

describe('saveImage outcomes', () => {
  afterEach(() => vi.unstubAllGlobals())

  it("'shared' when the share sheet completes", async () => {
    const b = browser(() => Promise.resolve())
    expect(await saveImage(file, true)).toBe('shared')
    expect(b.downloaded).not.toHaveBeenCalled()
  })

  it("'cancelled' when the share sheet reports AbortError (iOS may do this even after saving)", async () => {
    const b = browser(() => Promise.reject(new DOMException('closed', 'AbortError')))
    expect(await saveImage(file, true)).toBe('cancelled')
    expect(b.downloaded).not.toHaveBeenCalled()
  })

  it("any other share error falls through to a download: 'downloaded'", async () => {
    const b = browser(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
    expect(await saveImage(file, true)).toBe('downloaded')
    expect(b.downloaded).toHaveBeenCalledOnce()
  })

  it("no share sheet (Android, computers): 'downloaded'", async () => {
    const b = browser()
    expect(await saveImage(file, false)).toBe('downloaded')
    expect(b.downloaded).toHaveBeenCalledOnce()
  })
})

describe('after saving', () => {
  it.each(['shared', 'downloaded', 'cancelled'] as const)("'%s' always leads to the post-save screen", () => {
    expect(viewAfterSave()).toEqual({ step: 4, done: true })
  })
})
