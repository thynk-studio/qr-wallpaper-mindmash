import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { SavedData } from '../../lib/storage'
import { focusRing, helpClass, inputClass, labelHint, labelRow, stepTitle } from '../styles'

/**
 * Limits, tested against the wallpaper. Title and company: 25, one line each (they fit at full size in
 * practice). Name: 40, so long names aren't cut short; a name that doesn't fit one line at 60 % of its
 * size wraps to a second line.
 */
export const NAME_MAX = 40
export const TITLE_MAX = 25
export const COMPANY_MAX = 25
/** The counter turns blue this many characters before the limit, and red at the limit. */
const WARN_BEFORE = 5
/** The counter only shows once this share of the limit is used. */
const COUNTER_FROM = 0.8
/** The preview shrinks so it fits above the bottom bar, but never below this height (then the step scrolls). */
const PREVIEW_MIN_HEIGHT = 160

type Props = {
  name: string
  title: string
  company: string
  /** "Show QR code only": the wallpaper leaves out name, title and company. */
  qrOnly: boolean
  onChange: (patch: Partial<SavedData>) => void
  /** Live preview of the content block at a given maximum height (CSS px), cropped from the wallpaper. */
  preview: (maxHeight: number | undefined) => ReactNode
}

type FieldProps = {
  id: string
  label: string
  value: string
  max: number
  placeholder: string
  autoComplete: string
  onChange: (value: string) => void
}

/** Optional text field with a hard limit and an "X/limit" counter that appears at 80 % of the limit and warns near it. */
function LimitedField({ id, label, value, max, placeholder, autoComplete, onChange }: FieldProps) {
  const count = value.length
  const tone = count >= max ? 'text-danger' : count >= max - WARN_BEFORE ? 'text-action' : ''
  const showCount = count >= Math.ceil(max * COUNTER_FROM)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={labelRow}>
        {label}
        {showCount && (
          <span className={labelHint} aria-hidden="true">
            <span className={tone}>
              {count}/{max}
            </span>
          </span>
        )}
      </label>
      <input
        id={id}
        className={inputClass}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={max}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
        aria-describedby={`${id}-count`}
      />
      <span id={`${id}-count`} className="sr-only" aria-live="polite">
        {count >= max ? `Limit of ${max} characters reached` : `Optional, up to ${max} characters`}
      </span>
    </div>
  )
}

/**
 * Step 2: "Show QR code only" right under the title, then name, title and company, all optional (left empty, the
 * wallpaper is just the QR code and its label), each with a character limit. With "Show QR code only" on, the fields
 * are hidden (they keep their text) and the wallpaper leaves the text out; only the switch and a larger preview remain. Below them a live preview of the content,
 * as large as fits: like the Step 3 preview, it takes the height left in the scroll area once everything else is placed,
 * so the whole card (with "SCAN TO CONNECT.") stays visible above the bottom bar, down to PREVIEW_MIN_HEIGHT.
 */
export function StepAbout({ name, title, company, qrOnly, onChange, preview }: Props) {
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
      setPreviewH(Math.floor(Math.max(PREVIEW_MIN_HEIGHT, area.clientHeight - others)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(area)
    ro.observe(root)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={rootRef} className="flex flex-col gap-3.5 pb-6">
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Add your details
      </h1>
      <div className="flex flex-col">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <span id="qr-only-label" className="text-[14px] font-semibold">
            Show QR code only
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={qrOnly}
            aria-labelledby="qr-only-label"
            aria-describedby="qr-only-help"
            onClick={() => onChange({ qrOnly: !qrOnly })}
            className={`relative h-7 w-12 shrink-0 rounded-pill transition-colors ${qrOnly ? 'bg-action' : 'bg-chip-line'} ${focusRing}`}
          >
            <span aria-hidden="true" className={`absolute top-[3px] size-[22px] rounded-full transition-[left] ${qrOnly ? 'left-[23px] bg-white' : 'left-[3px] bg-ink'}`} />
          </button>
        </div>
        {/* True: the switch hides the three fields and leaves the text off the wallpaper (the fields keep their text). */}
        <p id="qr-only-help" className={helpClass}>
          Hides name, title and company.
        </p>
      </div>
      {/* "Show QR code only" hides the fields (they keep their text) and gives the preview their room. */}
      {!qrOnly && (
        <>
          <p className={helpClass}>All fields are optional.</p>
          <LimitedField id="f-name" label="Name" value={name} max={NAME_MAX} placeholder="Your name" autoComplete="name" onChange={(name) => onChange({ name })} />
          <LimitedField id="f-title" label="Job title" value={title} max={TITLE_MAX} placeholder="Your title" autoComplete="organization-title" onChange={(title) => onChange({ title })} />
          <LimitedField id="f-company" label="Company" value={company} max={COMPANY_MAX} placeholder="Your company" autoComplete="organization" onChange={(company) => onChange({ company })} />
        </>
      )}
      <div ref={previewRef} className="pt-1">
        {preview(previewH === undefined ? undefined : previewH - 4)}
      </div>
    </div>
  )
}
