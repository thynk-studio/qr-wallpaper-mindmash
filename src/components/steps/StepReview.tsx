import { useEffect, useRef, useState, type ReactNode } from 'react'
import { buttonDanger, buttonSecondary, cardClass, focusRing, helpClass, stepTitle, textAction } from '../styles'

export type SummaryRow = { label: string; step: 1 | 2 | 3; /** The current value, shown under the label (only where given). */ value?: string }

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

/**
 * Step 4: preview with overlay toggle, three EDIT rows, the privacy line and "Delete my data" (with a confirmation).
 * The privacy line is true: everything entered is kept in this browser's local storage (checked in source and build).
 */
export function StepReview({ preview, overlay, onOverlayChange, rows, onEdit, notice, error, storageNote, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false)
  const keepRef = useRef<HTMLButtonElement>(null)
  // The confirmation opens with focus on "Keep", the safe choice.
  useEffect(() => {
    if (confirming) keepRef.current?.focus()
  }, [confirming])

  return (
    <div className="flex flex-col gap-3 pb-6">
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Save and set your wallpaper
      </h1>
      <div className="flex justify-center py-0.5">{preview}</div>

      <div className="flex min-h-11 items-center justify-between gap-3">
        <span id="overlay-label" className="text-[14px] font-semibold">
          Preview lock screen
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
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold">{r.label}</span>
              {r.value && <span className={`${helpClass} truncate`}>{r.value}</span>}
            </span>
            <button type="button" className={textAction} aria-label={`Edit ${r.label}`} onClick={() => onEdit(r.step)}>
              Edit
            </button>
          </li>
        ))}
      </ul>
      {error}

      <p className="pt-1 text-center text-[13px] leading-[1.5] text-muted">Everything you enter stays in your browser only.</p>
      {!confirming ? (
        <button
          type="button"
          // Mirrors the Bits & Pretzels edition's delete link: 12 px, muted (4.96:1 on the page), body weight, underline
          // 2 px below, darker on hover; 44 px tall tap area through min-height, not a visible change.
          className={`mx-auto -mt-1 inline-flex min-h-11 min-w-11 items-center rounded-sm px-3 text-[12px] text-muted underline underline-offset-2 hover:text-ink ${focusRing}`}
          onClick={() => setConfirming(true)}
        >
          Delete my data
        </button>
      ) : (
        <div role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-text" className={`${cardClass} flex flex-col gap-2 p-4`}>
          <h2 id="delete-title" className="text-[18px] leading-[1.2] font-bold uppercase">
            Delete your data?
          </h2>
          <p id="delete-text" className="text-[14px] leading-[1.45] text-ink">
            This removes your name, title, company, LinkedIn link and background from this browser. Wallpapers you already saved stay on your phone.
          </p>
          <div className="mt-1 flex gap-2.5">
            <button type="button" className={`${buttonDanger} flex-1`} onClick={onDelete}>
              Delete
            </button>
            <button ref={keepRef} type="button" className={`${buttonSecondary} flex-1`} onClick={() => setConfirming(false)}>
              Keep
            </button>
          </div>
        </div>
      )}
      {storageNote && <p className="text-center text-[12px] leading-[1.5] text-muted">{storageNote}</p>}
    </div>
  )
}
