import { useState, type ReactNode } from 'react'
import { cardClass, focusRing, stepTitle, textAction } from '../styles'

export type SummaryRow = { label: string; step: 1 | 2 | 3 }

type Props = {
  preview: ReactNode
  overlay: boolean
  onOverlayChange: (value: boolean) => void
  rows: SummaryRow[]
  onEdit: (step: 1 | 2 | 3) => void
  notice: ReactNode
  error: ReactNode
  storageNote: string | null
  onDelete: () => void
}

/** Step 4 (mockup screen 5): preview with overlay toggle, three EDIT rows, privacy line. */
export function StepReview({ preview, overlay, onOverlayChange, rows, onEdit, notice, error, storageNote, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="flex flex-col gap-3 pb-6">
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Save your wallpaper
      </h1>
      <div className="flex justify-center py-0.5">{preview}</div>

      <div className="flex min-h-11 items-center justify-between gap-3">
        <span id="overlay-label" className="text-[14px] font-semibold">
          Show lock screen overlay
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={overlay}
          aria-labelledby="overlay-label"
          onClick={() => onOverlayChange(!overlay)}
          className={`relative h-7 w-12 shrink-0 rounded-pill transition-colors ${overlay ? 'bg-action' : 'bg-chip-line'} ${focusRing}`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-[3px] size-[22px] rounded-full transition-[left] ${overlay ? 'left-[23px] bg-white' : 'left-[3px] bg-ink'}`}
          />
        </button>
      </div>
      {notice}

      <ul className={`${cardClass} overflow-hidden`}>
        {rows.map((r, i) => (
          <li key={r.label} className={`flex min-h-[56px] items-center justify-between gap-3 pr-2 pl-3.5 ${i ? 'border-t border-track' : ''}`}>
            <span className="text-[15px] font-semibold">{r.label}</span>
            <button type="button" className={textAction} onClick={() => onEdit(r.step)}>
              Edit<span className="sr-only"> {r.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {error}

      {!confirming ? (
        <p className="text-center text-[12px] leading-[1.5] text-muted">
          Your data stays on this device.{' '}
          <button type="button" className={`inline-flex min-h-11 items-center rounded-sm underline underline-offset-2 hover:text-ink ${focusRing}`} onClick={() => setConfirming(true)}>
            Delete my data
          </button>
        </p>
      ) : (
        <div role="group" aria-label="Delete my data" className={`${cardClass} flex flex-col items-center gap-1 p-3 text-center`}>
          <p className="text-[14px] font-bold">Delete everything saved on this device?</p>
          <div className="flex gap-4">
            <button type="button" className={`${textAction} text-danger`} onClick={onDelete}>
              Yes, delete
            </button>
            <button type="button" className={textAction} onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {storageNote && <p className="text-center text-[12px] leading-[1.5] text-muted">{storageNote}</p>}
    </div>
  )
}
