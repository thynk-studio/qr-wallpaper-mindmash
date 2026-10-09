import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WELCOME_THEME } from '../../config/tokens'
import { Welcome } from './Welcome'

const render = (theme?: 'light' | 'dark') => renderToStaticMarkup(<Welcome onStart={() => {}} theme={theme} />)

describe('Welcome hero card', () => {
  it('the navy (dark) theme is the default', () => {
    expect(WELCOME_THEME).toBe('dark')
    const html = render()
    expect(html).toContain('mindmash-logo-light.svg')
    expect(html).toMatch(/<button[^>]*border-0/)
  })

  it('keeps the headline as the focusable h1, in three lines, the last one the lime tag', () => {
    const html = render()
    expect(html).toMatch(/<h1 data-step-heading="true" tabindex="-1"[^>]*>/)
    const h1 = html.slice(html.indexOf('<h1'), html.indexOf('</h1>'))
    expect([...h1.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(['Good talks', 'deserve', 'a follow-up'])
  })

  it('shows the supporting line without a final full stop, and the button and credit line', () => {
    const html = render()
    expect(html).toContain('>Your LinkedIn QR code on your lock screen makes it one scan</p>')
    expect(html).toContain('Create your wallpaper')
    expect(html).toContain('THYNK Studio')
  })

  it('light: the dark logo and the bordered button; dark: the light logo and a borderless button', () => {
    const light = render('light')
    expect(light).toContain('mindmash-logo-dark.svg')
    expect(light).toMatch(/<button[^>]*border-2 border-black/)
    const dark = render('dark')
    expect(dark).toContain('mindmash-logo-light.svg')
    expect(dark).toMatch(/<button[^>]*border-0/)
    expect(dark).toContain('welcome-dark')
  })

  it('the h1 is only as wide as its widest white line; the lime tag fills that width without widening it', () => {
    const html = render()
    expect(html).toMatch(/<h1[^>]*class="relative w-fit /)
    const tag = html.match(/<span class="block text-center[^"]*" style="([^"]*)">a follow-up<\/span>/)?.[1] ?? ''
    expect(tag).toContain('width:0')
    expect(tag).toMatch(/min-width:calc\(100% - /)
    expect(tag).not.toContain('translateX')
  })

  it('the lime badge is an empty, decorative shape; there is no arrow tab', () => {
    for (const theme of ['dark', 'light'] as const) {
      const html = render(theme)
      expect(html).toMatch(/<div aria-hidden="true" class="absolute -top-\[1\.15rem\] right-5 [^"]*" style="background:#C2F84B"><\/div>/)
      expect(html).not.toContain('<img src="/assets/mindmash-robot')
      expect(html).not.toMatch(/-bottom-\[1\.15rem\]|M14 5v17/)
      // The card's top and bottom padding are the same.
      expect(html).toMatch(/class="relative isolate [^"]* py-\[4\.5rem\] /)
    }
  })

  it('credit line: a lime heart with a space on both sides', () => {
    const html = render()
    expect(html).toMatch(/Made with <svg[^>]*class="mx-\[0\.1em\][^"]*"[^>]*><path fill="#C2F84B"[^>]*><\/path><\/svg> by THYNK Studio/)
  })
})
