/** Why a value isn't a usable profile handle. `too-short` and `empty` are only shown after leaving the field. */
export type LinkedInError = 'empty' | 'short-link' | 'not-personal' | 'not-linkedin' | 'bad-handle' | 'too-short'

export type LinkedInResult = { ok: true; name: string; url: string } | { ok: false; code: LinkedInError; error: string }

/** Shown in front of the field on step 1; people type or paste only what comes after it. */
export const PROFILE_PREFIX = 'linkedin.com/in/'

export const MESSAGES: Record<LinkedInError, string> = {
  empty: 'Please add your LinkedIn profile.',
  'short-link': 'Short links (lnkd.in) can’t be read. Please paste the full profile link or upload your QR screenshot.',
  'not-personal': 'This looks like a company or other LinkedIn page. Please use your personal profile link.',
  'not-linkedin': 'This doesn’t look like a LinkedIn link.',
  'bad-handle': 'Please use only the part after linkedin.com/in/.',
  'too-short': 'Please use only the part after linkedin.com/in/.',
}

/** Letters and numbers in any script (with their accents and marks), underscore and hyphen. */
const HANDLE_CHARS = /^[\p{L}\p{M}\p{N}_-]+$/u
const HANDLE_MIN = 2
const HANDLE_MAX = 100
const PROFILE_PATH = /^\/in\/([^/?#]*)/i

const fail = (code: LinkedInError): LinkedInResult => ({ ok: false, code, error: MESSAGES[code] })

/** True if the text is (the start of) a link rather than a bare handle. */
export const looksLikeLink = (s: string) => /[/.:]/.test(s.trim())

function checkHandle(handle: string): LinkedInResult {
  if (!HANDLE_CHARS.test(handle) || handle.length > HANDLE_MAX) return fail('bad-handle')
  if (handle.length < HANDLE_MIN) return fail('too-short')
  return { ok: true, name: handle, url: `https://www.linkedin.com/in/${encodeURIComponent(handle)}` }
}

/**
 * Reads what the person typed or pasted: just the handle ("yourname", also "@yourname"), or a full profile
 * link with or without https:// and www., a regional (de.) or mobile (m.) subdomain, encoded characters,
 * a trailing slash, extra path parts or tracking parameters (?utm_…).
 * Returns the clean handle and the link https://www.linkedin.com/in/<handle>, which the QR code encodes.
 */
export function normalizeLinkedIn(raw: string): LinkedInResult {
  const input = raw.trim()
  if (!input) return fail('empty')
  if (!looksLikeLink(input)) {
    let handle = input.replace(/^@/, '')
    // A typed percent-encoded name ("m%C3%BCller-anna"), decoded as for pasted links.
    if (handle.includes('%'))
      try {
        handle = decodeURIComponent(handle)
      } catch {
        // Broken escape: check it as typed.
      }
    return checkHandle(handle)
  }

  // "in/yourname" or "/in/yourname": the part of a link without the host.
  const pathOnly = input.match(/^\/?in\/(.*)$/i)
  const withHost = pathOnly ? `linkedin.com/in/${pathOnly[1]}` : input
  let parsed: URL
  try {
    parsed = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(withHost) ? withHost : `https://${withHost}`)
  } catch {
    return fail('not-linkedin')
  }
  const host = parsed.hostname.toLowerCase()
  if (host === 'lnkd.in' || host.endsWith('.lnkd.in')) return fail('short-link')
  if ((host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) || !/^https?:$/.test(parsed.protocol)) return fail('not-linkedin')
  const match = parsed.pathname.match(PROFILE_PATH)
  if (!match) return fail('not-personal')

  let handle = match[1]
  try {
    handle = decodeURIComponent(handle) // "j%C3%BCrgen" → "jürgen"
  } catch {
    // Broken escape: check it as typed.
  }
  return checkHandle(handle.replace(/^@/, ''))
}

/**
 * What the field should hold after typing or pasting `raw`: a full profile link or "@handle" becomes just
 * the clean handle. Anything else stays as typed, so it can be corrected. A short link or another
 * LinkedIn page is reported through `error`.
 */
export function cleanProfileInput(raw: string): { value: string; result: LinkedInResult } {
  const trimmed = raw.trim()
  if (!looksLikeLink(trimmed) && !trimmed.startsWith('@')) return { value: raw, result: normalizeLinkedIn(raw) }
  const result = normalizeLinkedIn(trimmed)
  return { value: result.ok ? result.name : raw, result }
}

/** For saved values: a full link becomes the handle, anything else is kept. */
export const profileNameFrom = (raw: string) => cleanProfileInput(raw).value

/** Letters and numbers in any script (with their marks), hyphen, underscore, or a percent-encoded byte (%C3). */
const PLAUSIBLE_SLUG = /^(?:[\p{L}\p{M}\p{N}_-]|%[0-9A-Fa-f]{2})+$/u
export const SLUG_MIN = 3
export const SLUG_MAX = 100

/**
 * Whether a profile name looks like it could be a LinkedIn profile, deliberately lenient (the app can't check that a
 * profile exists): after profileNameFrom() has reduced a pasted full link or "@name" to the name, 3 to 100 characters
 * of letters, digits, hyphen, underscore and percent-encoded bytes. No spaces, slashes, dots or other symbols. No length
 * pattern or ID suffix is required.
 */
export function isPlausibleProfileSlug(slug: string): boolean {
  const name = profileNameFrom(slug).trim()
  return name.length >= SLUG_MIN && name.length <= SLUG_MAX && PLAUSIBLE_SLUG.test(name)
}
