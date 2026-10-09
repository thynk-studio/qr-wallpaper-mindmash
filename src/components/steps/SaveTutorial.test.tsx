import { renderToStaticMarkup } from 'react-dom/server'
import { isValidElement, type ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectPlatform } from '../../lib/screenSize'
import { PHOTOS_URL, SaveTutorial, SaveTutorialBar } from './SaveTutorial'

const render = (props: Parameters<typeof SaveTutorial>[0]) => renderToStaticMarkup(<SaveTutorial {...props} />)
const NOT_SAVED = 'Your image has not been saved yet.'

describe('post-save screen', () => {
  it.each(['shared', 'downloaded'] as const)("'%s': no note, the steps right away", (outcome) => {
    const html = render({ platform: 'ios', outcome, onSaveAgain: () => {} })
    expect(html).not.toContain(NOT_SAVED)
    expect(html).not.toContain('Save again')
    expect(html).toContain('Saved')
    expect(html).toContain('Use as Wallpaper')
  })

  it("'cancelled': the note and a Save again button above the steps", () => {
    const html = render({ platform: 'ios', outcome: 'cancelled', onSaveAgain: () => {} })
    expect(html).toContain(NOT_SAVED)
    expect(html).toContain('Save again')
    expect(html.indexOf(NOT_SAVED)).toBeLessThan(html.indexOf('Use as Wallpaper'))
    expect(html).not.toContain('>Saved<')
  })

  it('iPhone: only the iPhone steps, no tabs', () => {
    const html = render({ platform: 'ios', outcome: 'shared' })
    expect(html).toContain('Adjust the wallpaper with two fingers to fit your screen.')
    expect(html).toContain('Use as Wallpaper')
    expect(html).not.toContain('Files › Downloads')
    expect(html).not.toContain('role="tablist"')
  })

  it('Android: only the Android steps, no tabs', () => {
    const html = render({ platform: 'android', outcome: 'downloaded' })
    expect(html).toContain('Files › Downloads')
    expect(html).not.toContain('Use as Wallpaper')
    expect(html).not.toContain('role="tablist"')
  })

  it('computer or unknown: both, with tabs and the "send it to your phone first" note', () => {
    const html = render({ platform: 'other', outcome: 'downloaded' })
    expect(html).toContain('role="tablist"')
    expect(html).toContain('Send the image to your phone first')
  })
})

describe('post-save bottom bar', () => {
  const UA = {
    iPhone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    Android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36',
  }
  afterEach(() => vi.unstubAllGlobals())
  const bar = (ua: string) => {
    vi.stubGlobal('navigator', { userAgent: ua, maxTouchPoints: 0 })
    return renderToStaticMarkup(<SaveTutorialBar platform={detectPlatform()} onMakeAnother={() => {}} />)
  }

  it('iPhone: OPEN PHOTOS (a link to the Photos app) above MAKE ANOTHER, 12 px apart', () => {
    const html = bar(UA.iPhone)
    expect(PHOTOS_URL).toBe('photos-redirect://')
    expect(html).toMatch(/^<div class="flex w-full flex-col gap-3"><a href="photos-redirect:\/\/" rel="noopener" class="[^"]*h-\[52px\][^"]*focus-visible:outline-2[^"]*">Open Photos<\/a><button type="button" class="[^"]*">Make another<\/button><\/div>$/)
  })

  it.each([['Android', UA.Android], ['desktop', UA.desktop]])('%s: only MAKE ANOTHER, as before', (_, ua) => {
    const html = bar(ua)
    expect(html).not.toContain('Open Photos')
    expect(html).not.toContain('photos-redirect')
    expect(html).toMatch(/^<button type="button" class="[^"]*flex-1">Make another<\/button>$/)
  })

  // MAKE ANOTHER calls its handler in both layouts (the element's own onClick, without a DOM).
  it.each(['ios', 'android', 'other'] as const)('%s: MAKE ANOTHER starts over', (platform) => {
    const onMakeAnother = vi.fn()
    const find = (el: unknown): ReactElement<{ onClick?: () => void; children?: unknown }> | null => {
      if (!isValidElement(el)) return null
      const props = el.props as { children?: unknown; onClick?: () => void }
      if (el.type === 'button' && props.children === 'Make another') return el as ReactElement<{ onClick?: () => void }>
      for (const c of [props.children].flat()) {
        const hit = find(c)
        if (hit) return hit
      }
      return null
    }
    find(SaveTutorialBar({ platform, onMakeAnother }))!.props.onClick!()
    expect(onMakeAnother).toHaveBeenCalledTimes(1)
  })
})

describe('post-save bottom bar after a cancelled save', () => {
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36'
  afterEach(() => vi.unstubAllGlobals())
  const bar = (ua: string, outcome: 'shared' | 'downloaded' | 'cancelled' | null) => {
    vi.stubGlobal('navigator', { userAgent: ua, maxTouchPoints: 0 })
    return renderToStaticMarkup(<SaveTutorialBar platform={detectPlatform()} outcome={outcome} onMakeAnother={() => {}} />)
  }

  it('iPhone, not saved yet: no OPEN PHOTOS, only MAKE ANOTHER, as on Android', () => {
    const html = bar(IPHONE, 'cancelled')
    expect(html).not.toContain('photos-redirect')
    expect(html).toMatch(/^<button type="button" class="[^"]*flex-1">Make another<\/button>$/)
  })

  it.each(['shared', 'downloaded', null] as const)('iPhone, saved (%s): OPEN PHOTOS above MAKE ANOTHER', (outcome) => {
    expect(bar(IPHONE, outcome)).toMatch(/^<div class="flex w-full flex-col gap-3"><a href="photos-redirect:\/\/"[^>]*>Open Photos<\/a><button/)
  })

  it.each(['shared', 'cancelled', null] as const)('Android (%s): MAKE ANOTHER only, unchanged', (outcome) => {
    expect(bar(ANDROID, outcome)).toMatch(/^<button type="button" class="[^"]*flex-1">Make another<\/button>$/)
  })

  it('the not-saved box uses the SAVE_ERROR colors; SAVE AGAIN keeps the primary style', () => {
    const html = render({ platform: 'ios', outcome: 'cancelled', onSaveAgain: () => {} })
    expect(html).toMatch(/<div role="status" class="[^"]*border[^"]*" style="border-color:#FF5C4D;background:#FED0CB"><p class="[^"]*" style="color:#FF5C4D">Your image has not been saved yet\.<\/p><button type="button" class="[^"]*border-2 border-black bg-accent[^"]*">Save again<\/button>/)
  })
})
