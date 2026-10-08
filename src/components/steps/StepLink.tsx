import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BRAND, UI } from '../../config/tokens'
import { linkFieldState, QR_GENERATING_MS } from '../../lib/linkField'
import { cleanProfileInput, looksLikeLink, normalizeLinkedIn, PROFILE_PREFIX } from '../../lib/linkedin'
import { buttonSecondarySmall, cardClass, focusRing, helpClass, labelRow, stepTitle, textAction } from '../styles'

type Props = {
  /** The LinkedIn profile name (the part after linkedin.com/in/). */
  url: string
  onUrlChange: (name: string) => void
  /** Goes up each time Next (or Done) is tapped without a valid link: show why and move focus to the field. */
  attempt: number
  /** The real QR code for the current link, cropped from the rendered wallpaper (same renderer and mark). */
  qrPreview: ReactNode
}

/** The hint (and the start of the QR animation) wait for this pause in typing. */
const SETTLE_MS = 600

/**
 * After a validated link has stayed unchanged for 600 ms: a spinner with "Generating your personal QR code" for
 * QR_GENERATING_MS, then a cross-fade to the real QR code with "Ready.". `animate` is false for a link that was already
 * shown (back on this step, unchanged): then the final state shows at once. Reduced motion: a static ring, then a fade.
 * The box keeps one size in both phases, so nothing below it moves.
 */
function QrBuild({ animate, preview }: { animate: boolean; preview: ReactNode }) {
  // Decided once, when it appears: later renders (the link is then marked as shown) must not cut the animation short.
  const [generating, setGenerating] = useState(animate)
  const [fade] = useState(animate)
  useEffect(() => {
    if (!generating) return
    const t = window.setTimeout(() => setGenerating(false), QR_GENERATING_MS)
    return () => clearTimeout(t)
  }, [generating])
  return (
    <div className="flex flex-col items-center gap-2 pt-1">
      <div aria-hidden="true" className="relative size-[112px]">
        {generating ? (
          <svg viewBox="0 0 80 80" className="qr-spinner absolute inset-[16px] size-[80px]">
            <circle cx="40" cy="40" r="34" fill="none" stroke={UI.track} strokeWidth="5" />
            <circle cx="40" cy="40" r="34" fill="none" stroke={BRAND.indigo} strokeWidth="5" strokeLinecap="round" strokeDasharray="64 150" />
          </svg>
        ) : (
          <>
            {fade && (
              <svg viewBox="0 0 80 80" className="qr-fade-out absolute inset-[16px] size-[80px]">
                <circle cx="40" cy="40" r="34" fill="none" stroke={UI.track} strokeWidth="5" />
              </svg>
            )}
            <div className={`absolute inset-0 ${fade ? 'qr-fade-in' : ''}`}>{preview}</div>
          </>
        )}
      </div>
      <p aria-live="polite" className={`${helpClass} text-center`}>
        {generating ? 'Generating your personal QR code' : 'Ready.'}
      </p>
    </div>
  )
}

/**
 * Step 1: fixed "linkedin.com/in/" prefix, or a QR screenshot. Next is always tappable; without a valid link it shows
 * an inline error under the field (role="alert") and focuses the field instead of moving on.
 */
export function StepLink({ url, onUrlChange, attempt, qrPreview }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  /** A pasted value that was refused without changing the field (an lnkd.in short link). */
  const [pasteError, setPasteError] = useState<string | null>(null)

  // The value the person stopped at: set 600 ms after the last change, or when they leave the field. A value already
  // there when the step opens counts as settled. A link read from a QR screenshot is already decoded: no wait.
  const [settledUrl, setSettledUrl] = useState(url)
  const [decodedUrl, setDecodedUrl] = useState<string | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => setSettledUrl(url), SETTLE_MS)
    return () => clearTimeout(t)
  }, [url])
  const settled = url === settledUrl || url === decodedUrl

  // Next tapped (since this screen opened) without a valid link: errors show right away, and an empty field gets the
  // "required" message. Both go away once a valid link is set.
  const [attemptAtOpen] = useState(attempt)
  const required = attempt > attemptAtOpen
  const field = linkFieldState(url, { settled, required })
  const { result } = field
  const error = pasteError ?? field.error

  // The QR animation starts once a validated link has stayed unchanged for 600 ms, and runs again only when the
  // validated link changes. A link already valid when the step opens, or the same link again after a pause in typing,
  // shows the final state at once. (State adjusted during render.)
  const link = field.valid && settled && result.ok ? result.url : null
  const [lastLink, setLastLink] = useState(field.valid && result.ok ? result.url : null)
  const [animateLink, setAnimateLink] = useState<string | null>(null)
  if (link && link !== lastLink) {
    setLastLink(link)
    setAnimateLink(link)
  } else if (!link && animateLink) {
    setAnimateLink(null)
  }
  const animateBuild = link !== null && link === animateLink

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
        setDecodedUrl(linkedIn.name)
        setPasteError(null)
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
        Add your LinkedIn profile
      </h1>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="linkedin-url" className={labelRow}>
          Paste your LinkedIn profile URL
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
              applyInput(text, true)
            }}
            onBlur={() => {
              setSettledUrl(url)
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
        {busy ? 'Reading QR code…' : 'Upload LinkedIn QR code'}
      </button>
      <div className="-mt-1.5 flex flex-col gap-1">
        <p className={helpClass}>If you already have a LinkedIn QR code, add it here.</p>
      </div>
      {uploadStatus && (
        <p role={uploadStatus.kind === 'error' ? 'alert' : 'status'} className={`text-[14px] font-medium ${uploadStatus.kind === 'error' ? 'text-danger' : 'text-ink'}`}>
          {uploadStatus.text}
        </p>
      )}

      {field.showRow && result.ok && (
        <div className={`${cardClass} flex min-w-0 items-center gap-2.5 rounded-btn py-1 pr-2 pl-3`}>
          <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-extrabold text-on-accent">
            ✓
          </span>
          <span className="min-w-0 flex-1 truncate text-[14px]">
            <span className="sr-only">Valid link: </span>linkedin.com/in/{result.name}
          </span>
          {/* Opens the profile link (result.url, https://www.linkedin.com/in/<name>) in a new tab. */}
          <a href={result.url} target="_blank" rel="noopener noreferrer" className={`${textAction} ${focusRing}`}>
            Test link<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      )}
      {link && <QrBuild key={link} animate={animateBuild} preview={qrPreview} />}
    </div>
  )
}
