import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { linkFieldState, LINK_REQUIRED, NOT_A_PROFILE, QR_GENERATING_MS } from '../../lib/linkField'
import { StepLink } from './StepLink'

const render = (url: string) => renderToStaticMarkup(<StepLink url={url} onUrlChange={() => {}} attempt={0} qrPreview={null} />)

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

  it('the generating phase lasts 2.5 s', () => {
    expect(QR_GENERATING_MS).toBe(2500)
  })
})
