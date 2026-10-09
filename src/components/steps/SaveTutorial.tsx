import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Platform } from '../../lib/screenSize'
import { SAVE_ERROR } from '../../config/tokens'
import type { SaveOutcome } from '../../lib/share'
import { buttonPrimary, buttonSecondary, focusRing, stepTitle } from '../styles'

type Props = {
  platform: Platform
  /** How saving ended. 'cancelled': the share sheet was closed (or iOS said so after saving): offer "Save again". */
  outcome?: SaveOutcome | null
  onSaveAgain?: () => void
  saving?: boolean
}
type Tab = 'ios' | 'android'

/**
 * Steps match how this app saves (verified):
 * - iPhone (Safari): the share sheet shows only the image → "Save Image" puts it in Photos.
 * - Android (Chrome) and computers: the PNG is downloaded (Chrome saves it to Downloads).
 */
const STEPS: Record<Tab, { title: string; items: ReactNode[]; tips: string[] }> = {
  ios: {
    title: 'iPhone',
    items: [
      <>
        Open <b>Photos</b> and select the wallpaper.
      </>,
      <>
        Tap <b>Share</b>, then <b>Use as Wallpaper</b>.
      </>,
      <>
        Adjust with two fingers until the whole wallpaper is visible and centered.
      </>,
      <>
        Tap <b>Add</b> and set it as your <b>Lock Screen</b>.
      </>,
    ],
    tips: [],
  },
  android: {
    title: 'Android',
    items: [
      <>
        Open the download, or find it in <b>Files › Downloads</b>.
      </>,
      <>
        Tap <b>⋮</b>, then <b>Use as</b> or <b>Set as wallpaper</b>.
      </>,
      <>
        Choose <b>Lock screen</b>.
      </>,
    ],
    tips: ['Menu names can differ by phone brand.'],
  },
}

/** The numbered steps (and tips) for one phone type. */
function StepList({ tab }: { tab: Tab }) {
  return (
    <>
      <ol className="flex flex-col gap-4 rounded-card border border-line bg-surface px-4 py-5">
        {STEPS[tab].items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-on-accent">
              {i + 1}
            </span>
            <span className="pt-0.5 text-[15px] leading-[1.45] font-light text-ink [&_b]:font-bold">{item}</span>
          </li>
        ))}
      </ol>
      {STEPS[tab].tips.map((tip) => (
        <p key={tip} className="text-[12px] leading-[1.5] text-muted">
          {tip}
        </p>
      ))}
    </>
  )
}

/**
 * After saving: how to set it as the lock screen. On an iPhone or iPad only the iPhone steps, on an Android phone only
 * the Android steps (no tabs). Only on a computer or an unknown device both, with tabs and a note to send the image to
 * the phone first. If the share sheet reported a cancel, a short note and "Save again" come first.
 */
export function SaveTutorial({ platform, outcome = null, onSaveAgain, saving = false }: Props) {
  const cancelled = outcome === 'cancelled'
  const [tab, setTab] = useState<Tab>('ios')
  const tabRefs = { ios: useRef<HTMLButtonElement>(null), android: useRef<HTMLButtonElement>(null) }
  const order: Tab[] = ['ios', 'android']

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const next = order[(order.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length]
    setTab(next)
    tabRefs[next].current?.focus()
  }

  const phone: Tab | null = platform === 'other' ? null : platform

  return (
    <div className="flex flex-col gap-3.5 pt-[max(8px,env(safe-area-inset-top))] pb-6">
      {/* "Saved" would contradict the note below after a cancel. */}
      {!cancelled && <p className="text-[12px] font-bold tracking-[0.1em] text-action uppercase">Saved</p>}
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Set it as your lock screen
      </h1>
      {cancelled && (
        <div role="status" className="flex flex-col gap-3 rounded-card border p-4" style={{ borderColor: SAVE_ERROR.border, background: SAVE_ERROR.background }}>
          <p className="text-[15px] leading-[1.45] font-semibold" style={{ color: SAVE_ERROR.text }}>
            Your image has not been saved yet.
          </p>
          {onSaveAgain && (
            <button type="button" className={`${buttonPrimary} w-full`} onClick={onSaveAgain} disabled={saving}>
              {saving ? 'Preparing…' : 'Save again'}
            </button>
          )}
        </div>
      )}

      {phone ? (
        <div className="flex flex-col gap-3">
          <StepList tab={phone} />
        </div>
      ) : (
        <>
          <p className="text-[15px] leading-[1.5] font-light text-muted">Send the image to your phone first, for example by AirDrop or email.</p>
          <div role="tablist" aria-label="Phone type" className="flex gap-1 rounded-btn border border-line bg-surface p-1" onKeyDown={onKey}>
            {order.map((t) => (
              <button
                key={t}
                ref={tabRefs[t]}
                id={`tab-${t}`}
                role="tab"
                type="button"
                aria-selected={tab === t}
                aria-controls={`panel-${t}`}
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
                className={`h-11 grow rounded-sm text-[14px] font-bold uppercase ${tab === t ? 'bg-accent text-on-accent' : 'text-muted'} ${focusRing}`}
              >
                {STEPS[t].title}
              </button>
            ))}
          </div>
          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-3">
            <StepList tab={tab} />
          </div>
        </>
      )}
    </div>
  )
}

/** Opens the Photos app on iPhone (the first tutorial step). A plain link, so it is a direct tap; if nothing opens, the page stays. */
export const PHOTOS_URL = 'photos-redirect://'

/**
 * The bottom bar of the post-save screen. iPhone (platform 'ios', the detection the tutorial already uses) after a save:
 * OPEN PHOTOS (primary, a link) above MAKE ANOTHER (secondary), stacked, 12 px apart. Not saved yet (a cancelled
 * share), Android and computers: MAKE ANOTHER only, as one full-width button.
 */
export function SaveTutorialBar({ platform, outcome = null, onMakeAnother }: { platform: Platform; outcome?: SaveOutcome | null; onMakeAnother: () => void }) {
  const showPhotos = platform === 'ios' && outcome !== 'cancelled'
  const makeAnother = (
    <button type="button" className={`${buttonSecondary} ${showPhotos ? 'w-full' : 'flex-1'}`} onClick={onMakeAnother}>
      Make another
    </button>
  )
  if (!showPhotos) return makeAnother
  return (
    <div className="flex w-full flex-col gap-3">
      <a href={PHOTOS_URL} rel="noopener" className={`${buttonPrimary} w-full`}>
        Open Photos
      </a>
      {makeAnother}
    </div>
  )
}
