import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { handleFieldEnter } from '../../lib/keyboard'
import type { SavedData } from '../../lib/storage'
import { collapsible, focusRing, helpClass, inputClass, labelHint, labelRow, stepTitle } from '../styles'

/**
 * Limits, tested against the wallpaper. Title and company: 25, one line each (they fit at full size in
 * practice). Name: 40, so long names aren't cut short; a name that doesn't fit one line at 60 % of its
 * size wraps to a second line.
 */
export const NAME_MAX = 40
export const TITLE_MAX = 25
export const COMPANY_MAX = 25
/** Hint text shown in an empty field (the placeholder attribute only, never a value, never on the wallpaper). */
export const NAME_PLACEHOLDER = 'Your name'
export const TITLE_PLACEHOLDER = 'Your title'
export const COMPANY_PLACEHOLDER = 'Your company'
/** The counter turns blue this many characters before the limit, and red at the limit. */
const WARN_BEFORE = 5
/** The preview shrinks so it fits above the bottom bar, but never below this height (then the step scrolls). */
const PREVIEW_MIN_HEIGHT = 160
/** With the fields shown, the preview is at most this share of the content width (it grows into the free space). */
const PREVIEW_MAX_WIDTH = 0.62

type Props = {
  name: string
  title: string
  company: string
  /** "Show QR code only": the wallpaper leaves out name, title and company. */
  qrOnly: boolean
  onChange: (patch: Partial<SavedData>) => void
  /** Live preview of the content block at a given maximum height (CSS px), cropped from the wallpaper. */
  preview: (maxHeight: number | undefined) => ReactNode
  /** Width / height of the previewed content block (null until the wallpaper is drawn). */
  previewRatio?: number | null
  /** The keyboard is open: the title and the preview are hidden, so the fields have the room. */
  compact?: boolean
  /** Opens the enlarged preview (PreviewDialog); focus returns to this button when it closes. */
  onEnlarge?: (button: HTMLButtonElement) => void
}

type FieldProps = {
  id: string
  label: string
  value: string
  max: number
  placeholder: string
  autoComplete: string
  enterKeyHint: 'next' | 'done'
  onChange: (value: string) => void
  onFocus: (field: HTMLElement) => void
}

/** Optional text field with a hard limit and an "X/limit" counter that warns near the limit. */
function LimitedField({ id, label, value, max, placeholder, autoComplete, enterKeyHint, onChange, onFocus }: FieldProps) {
  const count = value.length
  const tone = count >= max ? 'text-danger' : count >= max - WARN_BEFORE ? 'text-action' : ''
  return (
    <div className="flex scroll-mt-4 flex-col gap-1.5">
      <label htmlFor={id} className={labelRow}>
        {label}
        <span className={labelHint} aria-hidden="true">
          <span className={tone}>
            {count}/{max}
          </span>
        </span>
      </label>
      <input
        id={id}
        className={inputClass}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={max}
        enterKeyHint={enterKeyHint}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
        onKeyDown={(e) => handleFieldEnter(e, (next) => document.getElementById(next))}
        onFocus={(e) => onFocus(e.currentTarget.parentElement ?? e.currentTarget)}
        aria-describedby={`${id}-count`}
      />
      <span id={`${id}-count`} className="sr-only" aria-live="polite">
        {count >= max ? `Limit of ${max} characters reached` : `Optional, up to ${max} characters`}
      </span>
    </div>
  )
}

/**
 * Step 2: "(optional)" under the title, then "Show QR code only", then name, title and company, all optional (left empty, the
 * wallpaper is just the QR code and its label), each with a character limit. With "Show QR code only" on, the fields
 * are hidden (they keep their text) and the wallpaper leaves the text out; only the switch and a larger preview remain.
 * Below them a live preview of the content, as large as fits: it takes the height left in the scroll area once
 * everything else is placed (24 px above it, 16 px to the bottom bar), at most 62 % of the content width with the fields
 * shown, down to PREVIEW_MIN_HEIGHT (then the step scrolls).
 *
 * Keyboard (compact mode, set by App while the keyboard is open): the title and the preview are hidden, so
 * "(optional)", the switch and the three fields have the room. Enter moves Name → Job title → Company, and closes
 * the keyboard in Company. A focused field scrolls to the top of the scroll area (16 px margin), the next one below it.
 */
export function StepAbout({ name, title, company, qrOnly, onChange, preview, previewRatio = null, compact = false, onEnlarge }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const [previewH, setPreviewH] = useState<number | undefined>(undefined)

  useLayoutEffect(() => {
    const root = rootRef.current
    const area = root?.closest('main')
    if (!root || !area) return
    const fit = () => {
      // Exact (fractional) heights, so rounding never adds a pixel of scrolling.
      const h = (el: Element | null) => el?.getBoundingClientRect().height ?? 0
      const others = h(root) - h(previewRef.current)
      const free = area.clientHeight - others
      // With the fields: at most 62 % of the content width (the height that gives at that shape).
      const widthCap = !qrOnly && previewRatio ? (root.clientWidth * PREVIEW_MAX_WIDTH) / previewRatio : Infinity
      setPreviewH(Math.floor(Math.max(PREVIEW_MIN_HEIGHT, Math.min(free, widthCap))))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(area)
    ro.observe(root)
    return () => ro.disconnect()
  }, [qrOnly, previewRatio])

  // A focused field goes to the top of the scroll area once the keyboard is up (after the title has collapsed). Moving
  // between fields with the keyboard already up scrolls smoothly from where it is, without a jump.
  const pending = useRef<HTMLElement | null>(null)
  const scrollToField = (field: HTMLElement, delay: number) => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => field.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }), delay)
  }
  const onFieldFocus = (field: HTMLElement) => {
    if (compact) scrollToField(field, 0)
    else pending.current = field
  }
  useEffect(() => {
    if (!compact) return
    const field = pending.current
    pending.current = null
    if (field && field.contains(document.activeElement)) scrollToField(field, 160)
  }, [compact])

  return (
    <div ref={rootRef} data-keyboard-scroll="own" className="flex flex-col gap-3.5 pb-4">
      <div className={`${collapsible(compact)} ${compact ? '-mb-3.5' : ''}`} inert={compact}>
        <div className="min-h-0 overflow-hidden">
          <h1 data-step-heading tabIndex={-1} className={stepTitle}>
            Add your details
          </h1>
        </div>
      </div>
      {/* Close to the title it belongs to (6 px); with the title collapsed, at the top of the step. */}
      <p className={`${helpClass} ${compact ? '' : '-mt-2'}`}>(optional)</p>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span id="qr-only-label" className="text-[14px] font-semibold">
          Show QR code only
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={qrOnly}
          aria-labelledby="qr-only-label"
          onClick={() => onChange({ qrOnly: !qrOnly })}
          className={`relative h-7 w-12 shrink-0 rounded-pill transition-colors ${qrOnly ? 'bg-action' : 'bg-chip-line'} ${focusRing}`}
        >
          <span aria-hidden="true" className={`absolute top-[3px] size-[22px] rounded-full transition-[left] ${qrOnly ? 'left-[23px] bg-white' : 'left-[3px] bg-ink'}`} />
        </button>
      </div>
      {/* "Show QR code only" hides the fields (they keep their text) and gives the preview their room. */}
      {!qrOnly && (
        <>
          <LimitedField id="f-name" label="Name" value={name} max={NAME_MAX} placeholder={NAME_PLACEHOLDER} autoComplete="name" enterKeyHint="next" onChange={(name) => onChange({ name })} onFocus={onFieldFocus} />
          <LimitedField id="f-title" label="Job title" value={title} max={TITLE_MAX} placeholder={TITLE_PLACEHOLDER} autoComplete="organization-title" enterKeyHint="next" onChange={(title) => onChange({ title })} onFocus={onFieldFocus} />
          <LimitedField id="f-company" label="Company" value={company} max={COMPANY_MAX} placeholder={COMPANY_PLACEHOLDER} autoComplete="organization" enterKeyHint="done" onChange={(company) => onChange({ company })} onFocus={onFieldFocus} />
        </>
      )}
      {/* Hidden while the keyboard is open; 24 px above it (the 14 px gap plus 10). The whole preview is the button
          that opens the enlarged view; an expand icon sits on its bottom right corner, clear of the content. */}
      <div ref={previewRef} className={compact ? 'hidden' : 'mt-2.5'}>
        <button type="button" onClick={(e) => onEnlarge?.(e.currentTarget)} aria-label="Enlarge preview" className={`relative mx-auto block min-h-11 w-fit max-w-full min-w-11 rounded-card ${focusRing}`}>
          {preview(previewH)}
          <span aria-hidden="true" className="absolute -right-2 -bottom-2 grid size-7 place-items-center rounded-full border border-chip-line bg-page text-ink">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
            </svg>
          </span>
        </button>
      </div>
      {!compact && <p className={`${helpClass} -mt-2 text-center`}>Tap to enlarge</p>}
    </div>
  )
}
