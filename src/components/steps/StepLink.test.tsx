import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { linkFieldState, LINK_REQUIRED, NOT_A_PROFILE } from '../../lib/linkField'
import { StepLink } from './StepLink'

const render = (url: string) => renderToStaticMarkup(<StepLink url={url} onUrlChange={() => {}} attempt={0} />)

describe('Step 1 success row', () => {
  it('shows for "dan" at once, without waiting for a pause in typing', () => {
    expect(linkFieldState('dan', { settled: false, required: false }).showRow).toBe(true)
  })

  it('does not show for "da"', () => {
    expect(linkFieldState('da', { settled: false, required: false }).showRow).toBe(false)
    expect(linkFieldState('da', { settled: true, required: false }).showRow).toBe(false)
  })

  it('renders the check, the link (with "Valid link:" for screen readers) and "Test link", nothing that claims a verified profile', () => {
    const html = render('dan')
    expect(html).toContain('<span class="sr-only">Valid link: </span>linkedin.com/in/dan')
    expect(html).toContain('Test link')
    expect(html).not.toMatch(/link ready|found|verified/i)
    expect(render('da')).not.toContain('Valid link')
  })

  it('shows no QR preview or build animation below the success row', () => {
    const html = render('dan')
    expect(html).not.toMatch(/Generating|Ready\.|<canvas|<svg viewBox="0 0 80 80"/)
  })

  it('the button reads "Upload LinkedIn QR code"', () => {
    expect(render('')).toContain('Upload LinkedIn QR code')
  })
})

describe('Step 1 hint', () => {
  it('waits for a pause before saying a value is not a profile link', () => {
    expect(linkFieldState('da', { settled: false, required: false }).error).toBeNull()
    expect(linkFieldState('da', { settled: true, required: false }).error).toBe(NOT_A_PROFILE)
    expect(linkFieldState('daniela.kunkel', { settled: true, required: false }).error).toBe(NOT_A_PROFILE)
  })

  it('shows at once after a tap on Next; an empty field keeps the "required" message', () => {
    expect(linkFieldState('da', { settled: false, required: true }).error).toBe(NOT_A_PROFILE)
    expect(linkFieldState('', { settled: true, required: true }).error).toBe(LINK_REQUIRED)
    expect(linkFieldState('', { settled: true, required: false }).error).toBeNull()
  })
})
