import { useEffect, useRef, useState } from 'react'
import { cleanProfileInput, looksLikeLink, normalizeLinkedIn, PROFILE_PREFIX, type LinkedInError } from '../../lib/linkedin'
import { buttonSecondarySmall, cardClass, focusRing, helpClass, introClass, labelRow, stepTitle, textAction } from '../styles'

type Props = {
  /** The LinkedIn profile name (the part after linkedin.com/in/). */
  url: string
  onUrlChange: (name: string) => void
  /** Goes up each time Next (or Done) is tapped without a valid link: show why and move focus to the field. */
  attempt: number
}

/** Shown when Next is tapped with the field empty (an invalid value shows its own, more specific error). */
export const LINK_REQUIRED = 'Add your LinkedIn profile link or upload your LinkedIn QR code to continue.'

/**
 * Step 1: fixed "linkedin.com/in/" prefix, or a QR screenshot. Next is always tappable; without a valid link it shows
 * an inline error under the field (role="alert") and focuses the field instead of moving on.
 */
export function StepLink({ url, onUrlChange, attempt }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  /** A pasted value that was refused without changing the field (an lnkd.in short link). */
  const [pasteError, setPasteError] = useState<string | null>(null)

  const result = normalizeLinkedIn(url)
  // Wrong characters, short links and other LinkedIn pages show right away; "too short" only after leaving the field.
  const LATER: LinkedInError[] = ['empty', 'too-short']
  // Next tapped (since this screen opened) without a valid link: errors show right away, and an empty field gets the
  // "required" message. Both go away once a valid link is set.
  const [attemptAtOpen] = useState(attempt)
  const required = attempt > attemptAtOpen
  const fieldError = !result.ok && url.trim() !== '' && (touched || required || !LATER.includes(result.code)) ? result.error : null
  const requiredError = required && !result.ok && url.trim() === '' ? LINK_REQUIRED : null
  const error = pasteError ?? fieldError ?? requiredError

  // Each tap on Next without a valid link moves focus to the field.
  useEffect(() => {
    if (attempt > attemptAtOpen) inputRef.current?.focus()
  }, [attempt, attemptAtOpen])

  /** Cleans a typed or pasted value: a full link or "@handle" becomes the clean handle. */
  function applyInput(raw: string, pasted: boolean) {
    const { value, result: r } = cleanProfileInput(raw)
    if (pasted && !r.ok && r.code === 'short-link') {
      setPasteError(r.error) // keep the field as it was
      return
    }
    setPasteError(null)
    onUrlChange(value)
  }

  async function handleQrFile(file: File | undefined) {
    if (!file) return
    setUploadStatus(null)
    if (!file.type.startsWith('image/')) {
      setUploadStatus({ kind: 'error', text: 'Choose an image, like a screenshot of your LinkedIn QR code.' })
      return
    }
    setBusy(true)
    try {
      const { decodeQrFromFile } = await import('../../lib/decodeQr')
      const text = (await decodeQrFromFile(file))?.trim()
      const linkedIn = text ? normalizeLinkedIn(text) : null
      if (!text) {
        setUploadStatus({ kind: 'error', text: "We couldn't find a QR code in this image. Try a sharper screenshot." })
      } else if (linkedIn?.ok) {
        onUrlChange(linkedIn.name)
        setPasteError(null)
        setTouched(true)
        setUploadStatus({ kind: 'ok', text: 'Found your LinkedIn link and added it above.' })
      } else {
        // A short link or a LinkedIn page that isn't a personal profile gets its own message;
        // anything else (WhatsApp, a website, plain text) is refused.
        const own = linkedIn && !linkedIn.ok && (linkedIn.code === 'short-link' || linkedIn.code === 'not-personal')
        setUploadStatus({ kind: 'error', text: own ? linkedIn.error : 'This QR code doesn’t contain a LinkedIn link.' })
      }
    } catch {
      setUploadStatus({ kind: 'error', text: "We couldn't open this image. Try another one." })
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Add your LinkedIn link
      </h1>
      <p className={introClass}>
        Your wallpaper gets a new QR code built from your LinkedIn link.
      </p>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="linkedin-url" className={labelRow}>
          LinkedIn link
        </label>
        {/* "linkedin.com/in/" is fixed; only the profile name is typed. Tapping the prefix focuses the input. */}
        <div
          className="flex h-12 w-full min-w-0 cursor-text items-center rounded-btn border border-field-line bg-input pl-3.5 text-[16px] focus-within:border-action focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus has-[[aria-invalid=true]]:border-danger"
          onClick={() => inputRef.current?.focus()}
        >
          <span aria-hidden="true" className="shrink-0 text-subtle select-none">
            {PROFILE_PREFIX}
          </span>
          <input
            ref={inputRef}
            id="linkedin-url"
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            placeholder="yourname"
            className="h-full min-w-0 flex-1 bg-transparent pr-3.5 pl-px font-medium text-ink outline-none placeholder:text-subtle"
            value={url}
            // Checked on every input and right after a paste: a full profile link becomes just the handle.
            onChange={(e) => applyInput(e.target.value, false)}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text/plain')
              if (!looksLikeLink(text) && !text.trim().startsWith('@')) return // a plain handle: let the browser insert it
              e.preventDefault()
              setTouched(true)
              applyInput(text, true)
            }}
            onBlur={() => {
              setTouched(true)
              if (url !== url.trim()) onUrlChange(url.trim())
            }}
            aria-invalid={!!error}
            aria-describedby="linkedin-url-error"
          />
        </div>
        <div id="linkedin-url-error" aria-live="polite">
          {error && (
            <p key={attempt} role="alert" className="pt-1 text-[14px] font-medium text-danger">
              {error}
            </p>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="flex items-center gap-2.5 text-[12px] font-bold tracking-[0.1em] text-subtle before:h-px before:flex-1 before:bg-track after:h-px after:flex-1 after:bg-track">
        OR
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => handleQrFile(e.target.files?.[0])} />
      <button type="button" className={`${buttonSecondarySmall} w-full`} onClick={() => fileRef.current?.click()} disabled={busy} >
        {busy ? 'Reading QR code…' : 'Add QR screenshot'}
      </button>
      <div className="-mt-1.5 flex flex-col gap-1">
        <p className={helpClass}>No link at hand? Add a screenshot of your LinkedIn QR code. The app only reads your link from it.</p>
        <p className={helpClass}>Open your QR code in the LinkedIn app, take a screenshot, and add it here.</p>
        {/* True: decodeQr.ts reads the image in the browser (local object URL, canvas, jsQR), nothing is sent anywhere, and
            only the decoded link is kept; the wallpaper never draws the screenshot. */}
        <p className={helpClass}>The screenshot is read on your device. It is never uploaded and does not appear on your wallpaper.</p>
      </div>
      {uploadStatus && (
        <p role={uploadStatus.kind === 'error' ? 'alert' : 'status'} className={`text-[14px] font-medium ${uploadStatus.kind === 'error' ? 'text-danger' : 'text-ink'}`}>
          {uploadStatus.text}
        </p>
      )}

      {result.ok && (
        <div className={`${cardClass} flex min-w-0 items-center gap-2.5 rounded-btn py-1 pr-2 pl-3`}>
          <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full border border-black bg-accent text-[11px] font-extrabold text-on-accent">
            ✓
          </span>
          <span className="shrink-0 text-[14px]">Link found</span>
          <span className="min-w-0 flex-1 truncate text-[14px]">linkedin.com/in/{result.name}</span>
          {/* Opens the profile link (result.url, https://www.linkedin.com/in/<name>) in a new tab. */}
          <a href={result.url} target="_blank" rel="noopener noreferrer" className={`${textAction} ${focusRing}`}>
            Open profile<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      )}
    </div>
  )
}
