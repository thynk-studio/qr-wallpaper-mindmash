import { describe, expect, it } from 'vitest'
import { cleanProfileInput, isPlausibleProfileSlug, MESSAGES, normalizeLinkedIn } from './linkedin'

describe('normalizeLinkedIn', () => {
  it.each([
    // Just the handle
    ['yourname', 'yourname'],
    ['  yourname ', 'yourname'],
    ['@yourname', 'yourname'],
    ['jo', 'jo'],
    ['jane_doe-42', 'jane_doe-42'],
    ['jürgen-müller', 'jürgen-müller'],
    ['王小明', '王小明'],
    // Full links, reduced to the handle
    ['https://www.linkedin.com/in/yourname?utm_source=share&utm_campaign=x', 'yourname'],
    ['https://de.linkedin.com/in/yourname/', 'yourname'],
    ['https://m.linkedin.com/in/yourname', 'yourname'],
    ['linkedin.com/in/yourname', 'yourname'],
    ['www.linkedin.com/in/yourname/details/experience/', 'yourname'],
    ['https://www.linkedin.com/in/j%C3%BCrgen-m%C3%BCller/', 'jürgen-müller'],
    ['https://www.linkedin.com/in/@yourname', 'yourname'],
    ['in/yourname', 'yourname'],
  ])('%s → %s', (input, name) => {
    expect(normalizeLinkedIn(input)).toEqual({ ok: true, name, url: `https://www.linkedin.com/in/${encodeURIComponent(name)}` })
  })

  it.each([
    ['https://lnkd.in/dAbC123', 'short-link'],
    ['lnkd.in/xyz', 'short-link'],
    ['https://www.linkedin.com/company/acme', 'not-personal'],
    ['linkedin.com/school/tum/', 'not-personal'],
    ['https://www.linkedin.com/feed/', 'not-personal'],
    ['https://www.linkedin.com/in/', 'bad-handle'],
    ['https://example.com/in/jane', 'not-linkedin'],
    ['https://linkedin.com.evil.com/in/jane', 'not-linkedin'],
    ['jane doe', 'bad-handle'],
    ['jane!', 'bad-handle'],
    ['a'.repeat(101), 'bad-handle'],
    ['j', 'too-short'],
  ] as const)('rejects %s (%s)', (input, code) => {
    expect(normalizeLinkedIn(input)).toEqual({ ok: false, code, error: MESSAGES[code] })
  })

  it('uses the exact messages from the brief', () => {
    expect(MESSAGES['short-link']).toBe('Short links (lnkd.in) can’t be read. Please paste the full profile link or upload your QR screenshot.')
    expect(MESSAGES['not-personal']).toBe('This looks like a company or other LinkedIn page. Please use your personal profile link.')
    expect(MESSAGES['bad-handle']).toBe('Please use only the part after linkedin.com/in/.')
  })
})

describe('cleanProfileInput', () => {
  it('replaces a pasted full link with the clean handle', () => {
    expect(cleanProfileInput('https://www.linkedin.com/in/yourname?utm_source=share&utm_campaign=x').value).toBe('yourname')
    expect(cleanProfileInput('@yourname').value).toBe('yourname')
  })
  it('keeps a short link or another page as typed, with its error', () => {
    const short = cleanProfileInput('https://lnkd.in/abc')
    expect(short.value).toBe('https://lnkd.in/abc')
    expect(short.result.ok).toBe(false)
    expect(cleanProfileInput('https://www.linkedin.com/company/acme').value).toBe('https://www.linkedin.com/company/acme')
  })
  it('leaves a plain handle alone while typing', () => {
    expect(cleanProfileInput('your').value).toBe('your')
  })
})

describe('isPlausibleProfileSlug', () => {
  it.each([
    ['dan', true],
    ['da', false],
    ['daniela-kunkel', true],
    ['daniela-kunkel-1a2b3c4d', true],
    ['https://www.linkedin.com/in/daniela-kunkel/?utm=x', true],
    ['a b', false],
    ['a/b', false],
    ['daniela.kunkel', false],
    ['m%C3%BCller-anna', true],
    ['a'.repeat(100), true],
    ['a'.repeat(101), false],
    ['', false],
    ['jürgen-müller', true],
    ['@dan', true],
    ['dan!', false],
  ])('%j → %s', (slug, ok) => {
    expect(isPlausibleProfileSlug(slug)).toBe(ok)
  })

  it('a typed percent-encoded name is usable for the QR code (decoded, then encoded again)', () => {
    expect(normalizeLinkedIn('m%C3%BCller-anna')).toEqual({ ok: true, name: 'müller-anna', url: 'https://www.linkedin.com/in/m%C3%BCller-anna' })
  })
})
