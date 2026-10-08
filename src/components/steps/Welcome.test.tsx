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

  it('the lime badge is an empty, decorative shape; the arrow tab is decorative and always has its hairline', () => {
    for (const theme of ['dark', 'light'] as const) {
      const html = render(theme)
      expect(html).toMatch(/<div aria-hidden="true" class="absolute -top-\[1\.35rem\][^"]*" style="background:#C2F84B"><\/div>/)
      expect(html).not.toContain('<img src="/assets/mindmash-robot')
      expect(html).toMatch(/<div aria-hidden="true" class="pointer-events-none absolute right-5 -bottom-\[1\.15rem\][^"]*" style="outline:1px solid rgba\(255, 255, 255, 0\.15\)"><svg/)
    }
  })
})
