import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SaveTutorial } from './SaveTutorial'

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
