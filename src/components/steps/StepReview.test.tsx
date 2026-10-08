import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StepReview } from './StepReview'

const html = renderToStaticMarkup(
  <StepReview preview={<div data-preview="" />} rows={[{ label: 'Background', step: 3 }]} onEdit={() => {}} notice={null} error={null} storageNote={null} onDelete={() => {}} />,
)

describe('Step 4', () => {
  it('headline and tagline, without a full stop', () => {
    expect(html).toMatch(/<h1 [^>]*>One last check and you’re done<\/h1>/)
    expect(html).toContain('>Check the preview and edit if necessary before you save it to your phone</p>')
    expect(html).not.toContain('Save and set your wallpaper')
  })
  it('has no "Preview lock screen" switch', () => {
    expect(html).not.toContain('Preview lock screen')
    expect(html).not.toContain('role="switch"')
  })
})
