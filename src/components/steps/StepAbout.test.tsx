import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StepAbout } from './StepAbout'

const render = (compact: boolean, text = { name: '', title: '', company: '' }) =>
  renderToStaticMarkup(<StepAbout {...text} qrOnly={false} onChange={() => {}} preview={() => <canvas data-testid="preview" />} compact={compact} />)

const inputTag = (html: string, id: string) => html.match(new RegExp(`<input id="${id}"[^>]*>`))?.[0] ?? ''

describe('Step 2 fields', () => {
  it('start empty: the hints are placeholders, not values, and the counters start at 0', () => {
    const html = render(false)
    expect(inputTag(html, 'f-name')).toContain('placeholder="Your name"')
    expect(inputTag(html, 'f-title')).toContain('placeholder="Your title"')
    expect(inputTag(html, 'f-company')).toContain('placeholder="Your company"')
    for (const id of ['f-name', 'f-title', 'f-company']) expect(inputTag(html, id)).toContain('value=""')
    expect(html).toContain('0/40')
    expect(html.match(/0\/25/g)).toHaveLength(2)
  })

  it('typed text is the whole value, nothing in front of it', () => {
    const html = render(false, { name: 'Daniela', title: '', company: '' })
    expect(inputTag(html, 'f-name')).toContain('value="Daniela"')
    expect(html).toContain('7/40')
  })

  it('Enter key hints: Name and Job title "next", Company "done"', () => {
    const html = render(false)
    expect(inputTag(html, 'f-name')).toContain('enterKeyHint="next"')
    expect(inputTag(html, 'f-title')).toContain('enterKeyHint="next"')
    expect(inputTag(html, 'f-company')).toContain('enterKeyHint="done"')
  })
})

describe('Step 2 compact mode (keyboard open)', () => {
  it('keyboard closed: title and preview shown', () => {
    const html = render(false)
    expect(html).not.toContain('inert')
    expect(html).toMatch(/<div class="mt-2\.5"><button type="button" aria-label="Enlarge preview" class="relative [^"]*min-h-11 [^"]*min-w-11[^"]*"><canvas/)
    expect(html).toContain('>Tap to enlarge</p>')
    expect(html).toContain('grid-rows-[1fr]')
  })

  it('keyboard open: title collapsed and inert, preview hidden; switch, note and fields stay', () => {
    const html = render(true)
    expect(html).toMatch(/<div class="grid [^"]*grid-rows-\[0fr\] opacity-0[^"]*" inert="">/)
    expect(html).toMatch(/<div class="hidden"><button type="button" aria-label="Enlarge preview"/)
    expect(html).not.toContain('Tap to enlarge')
    expect(html).toContain('Show QR code only')
    expect(html).toContain('>(optional)</p>')
    expect(html).not.toContain('All fields are optional')
    for (const id of ['f-name', 'f-title', 'f-company']) expect(inputTag(html, id)).not.toBe('')
  })
})
