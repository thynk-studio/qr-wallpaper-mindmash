import { isPlausibleProfileSlug, normalizeLinkedIn, type LinkedInError } from './linkedin'

/** Shown when Next is tapped with the field empty (an invalid value shows its own, more specific error). */
export const LINK_REQUIRED = 'Add your LinkedIn profile link or upload your LinkedIn QR code to continue.'
/** Shown after a pause in typing when the field has content that isn't a plausible profile name. */
export const NOT_A_PROFILE = 'That does not look like a LinkedIn profile link.'
/** How long "Generating your personal QR code" shows on Step 1 before the QR code fades in. */
export const QR_GENERATING_MS = 2500

/** Errors that say more than the hint (a short link, a company page): shown as before. */
const SPECIFIC: LinkedInError[] = ['short-link', 'not-personal']

/**
 * What Step 1 shows for a value (pure, so it can be tested without timers):
 * - `showRow`: the success row, as soon as the value is usable and plausible (no wait).
 * - `error`: a short-link or company-page message at once; the "not a profile" hint only after a pause (`settled`) or a
 *   tap on Next (`required`); the "required" message for an empty field after a tap on Next.
 */
export function linkFieldState(url: string, { settled, required }: { settled: boolean; required: boolean }) {
  const result = normalizeLinkedIn(url)
  const valid = result.ok && isPlausibleProfileSlug(url)
  const hasText = url.trim() !== ''
  const specificError = !result.ok && SPECIFIC.includes(result.code) ? result.error : null
  const hint = hasText && !valid && !specificError && (settled || required) ? NOT_A_PROFILE : null
  const requiredError = required && !hasText ? LINK_REQUIRED : null
  return { result, valid, showRow: valid, error: specificError ?? hint ?? requiredError }
}
