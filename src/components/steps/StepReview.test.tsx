import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StepReview } from './StepReview'

const html = renderToStaticMarkup(
  <StepReview preview={<div data-preview="" />} rows={[{ label: 'Background', step: 3 }]} onEdit={() => {}} notice={null} error={null} storageNote={null} onDelete={() => {}} />,
)

describe('Step 4', () => {
  it('headline and tagline, without a full stop', () => {
    expect(html).toMatch(/<h1 [^>]*>One last check<\/h1>/)
    expect(html).toContain('>Check the preview and edit if necessary before you save it to your phone</p>')
    expect(html).not.toContain('Save and set your wallpaper')
  })
  it('has no "Preview lock screen" switch', () => {
    expect(html).not.toContain('Preview lock screen')
    expect(html).not.toContain('role="switch"')
  })

  it('rows: only the link row has a value line; every EDIT says what it edits', () => {
    const rows = renderToStaticMarkup(
      <StepReview
        preview={null}
        rows={[
          { label: 'LinkedIn profile URL', step: 1, value: 'linkedin.com/in/daniela-kunkel' },
          { label: 'Profile details', step: 2 },
          { label: 'Background', step: 3 },
        ]}
        onEdit={() => {}}
        notice={null}
        error={null}
        storageNote={null}
        onDelete={() => {}}
      />,
    )
    const items = [...rows.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1])
    expect(items).toHaveLength(3)
    expect(items[0]).toContain('linkedin.com/in/daniela-kunkel')
    for (const item of items.slice(1)) expect(item).toMatch(/^<span class="flex min-w-0 flex-col"><span class="[^"]*">[^<]+<\/span><\/span>/)
    expect(rows).toContain('aria-label="Edit Background"')
    expect(rows).toContain('aria-label="Edit Profile details"')
  })
})
