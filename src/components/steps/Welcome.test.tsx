import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WELCOME_THEME } from '../../config/tokens'
import { Welcome } from './Welcome'

const render = (theme?: 'light' | 'dark') => renderToStaticMarkup(<Welcome onStart={() => {}} theme={theme} />)

describe('Welcome hero card', () => {
  it('the light theme is the default', () => {
    expect(WELCOME_THEME).toBe('light')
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

  it('the robot badge and arrow tab are decorative', () => {
    const html = render()
    expect(html).toMatch(/<div aria-hidden="true"[^>]*><img src="[^"]*mindmash-robot\.svg" alt=""/)
    expect(html).not.toMatch(/<button[^>]*>\s*<svg[^>]*viewBox="0 0 28 28"/)
  })
})
