import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ContentPreview } from './components/ContentPreview'
import { PhoneFrame } from './components/PhoneFrame'
import { PreviewDialog } from './components/PreviewDialog'
import { SaveTutorial, SaveTutorialBar } from './components/steps/SaveTutorial'
import { COMPANY_MAX, NAME_MAX, StepAbout, TITLE_MAX } from './components/steps/StepAbout'
import { StepBackground } from './components/steps/StepBackground'
import { StepLink } from './components/steps/StepLink'
import { StepReview, type SummaryRow } from './components/steps/StepReview'
import { Welcome } from './components/steps/Welcome'
import { buttonPrimary, buttonSecondary, collapsible, stepLabel } from './components/styles'
import { SIZE_PRESETS } from './config/presets'
import { useKeyboardViewport } from './hooks/useKeyboardViewport'
import { useStepHistory } from './hooks/useStepHistory'
import { useWallpaper } from './hooks/useWallpaper'
import { DEFAULT_BACKGROUND, DEFAULT_BG, normalizeBackground, parseBackground, parseGradient, wallpaperTheme } from './lib/background'
import { GRADIENT_DEFAULT } from './config/tokens'
import { qrGate } from './lib/contrast'
import { isCompact } from './lib/keyboard'
import { hashFor, LAST_STEP, progressFor, PROGRESS_TOTAL, qrContent, stepComplete, viewAfterSave, type Step } from './lib/flow'
import { normalizeLinkedIn, profileNameFrom } from './lib/linkedin'
import { QR_MARK_SRC } from './lib/qrMark'
import { detectPlatform, detectScreen, guessPreset, isPlausiblePhone } from './lib/screenSize'
import { saveImage, type SaveOutcome } from './lib/share'
import { clearData, loadData, saveData, withoutPlaceholder, type SavedData } from './lib/storage'

const DEFAULTS: SavedData = {
  url: '',
  name: '',
  title: '',
  company: '',
  bg: DEFAULT_BG,
  gradient: { ...GRADIENT_DEFAULT },
  qrOnly: false,
}

function initialData(): SavedData {
  const saved = loadData() ?? {}
  const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback)
  const bg = normalizeBackground(saved.bg)
  return {
    url: profileNameFrom(str(saved.url, '')),
    // Older versions allowed longer text: keep it within today's limits. Leftover placeholder words load as empty.
    name: withoutPlaceholder('name', str(saved.name, '')).slice(0, NAME_MAX),
    title: withoutPlaceholder('title', str(saved.title, '')).slice(0, TITLE_MAX),
    company: withoutPlaceholder('company', str(saved.company, '')).slice(0, COMPANY_MAX),
    // Nothing saved yet, or a value that isn't valid: the default gradient (black only when chosen).
    bg: bg ?? DEFAULT_BG,
    gradient: parseGradient(saved.gradient) ?? { ...GRADIENT_DEFAULT },
    qrOnly: saved.qrOnly === true,
  }
}

/** Loads a data URL into an <img> the canvas can draw (null while loading or if missing). */
function useImage(src: string | null): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null)
  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.onload = () => setLoaded({ src, img })
    img.onerror = () => setLoaded(null)
    img.src = src
  }, [src])
  return src && loaded?.src === src ? loaded.img : null
}

const isDefault = (d: SavedData) => JSON.stringify(d) === JSON.stringify(DEFAULTS)

/** Preview widths in CSS px (mockup proportions, scaled to a ~390 px phone). */
const PREVIEW_WIDTH = { background: 132, save: 124 }

export default function App() {
  const keyboardOpen = useKeyboardViewport()
  const [detected] = useState(detectScreen)
  const [platform] = useState(detectPlatform)
  const [data, setData] = useState<SavedData>(initialData)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  // How the last save ended ('shared', 'downloaded' or 'cancelled'); the post-save screen adapts to it.
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null)
  const [storageNote, setStorageNote] = useState<string | null>(null)
  // Step 1: counts taps on Next (or Done) without a valid link; each one shows the inline error and focuses the field.
  const [linkAttempt, setLinkAttempt] = useState(0)
  // Shown once on Welcome after "Delete my data".
  const [deletedNotice, setDeletedNotice] = useState(false)
  // Step 2: the enlarged preview (a dialog with its own history entry, so Back closes it).
  const [enlarged, setEnlarged] = useState<HTMLButtonElement | null>(null)
  const closeEnlarged = useCallback(() => setEnlarged(null), [])
  const scrollRef = useRef<HTMLElement>(null)

  const { view, direction, go, back } = useStepHistory(data)
  // Step 2 with the keyboard open: header, title, bottom bar and preview step aside for the fields.
  const compact = isCompact(view.step, !!view.done, keyboardOpen)
  const update = (patch: Partial<SavedData>) => setData((d) => ({ ...d, ...patch }))

  // Output size: always detected on a phone (screen size × pixel density). No size picker.
  // On a computer, or if a phone reports an implausible size: iPhone shape (or Android on Android).
  const detectedOk = detected.isPhone && isPlausiblePhone(detected)
  const preset = SIZE_PRESETS[detected.isPhone ? guessPreset(platform) : 'iphone']
  const W = detectedOk ? detected.width : preset.width
  const H = detectedOk ? detected.height : preset.height

  const qr = qrContent(data)
  // "Show QR code only": the wallpaper leaves out the text; the fields keep it.
  const shown = data.qrOnly ? { name: '', title: '', company: '' } : { name: data.name, title: data.title, company: data.company }
  const bg = parseBackground(data.bg) ?? DEFAULT_BACKGROUND
  const theme = wallpaperTheme(bg)
  // The Mindmash mark is always part of the QR code, in both versions (navy circle, white circle).
  const markDark = useImage(QR_MARK_SRC.dark)
  const markLight = useImage(QR_MARK_SRC.light)
  const qrMark = useMemo(() => (markDark && markLight ? { dark: markDark, light: markLight } : null), [markDark, markLight])
  const fileName = `mindmash-wallpaper-${W}x${H}.png`
  const wp = useWallpaper(
    W,
    H,
    // A fallback size may land on a slightly different screen shape; a detected size is exact.
    { url: qr, name: shown.name, title: shown.title, company: shown.company, bg: data.bg, qrMark, minScreenRatio: detectedOk ? undefined : preset.minScreenRatio },
    fileName,
  )

  // Persist inputs
  useEffect(() => {
    const t = setTimeout(() => {
      if (isDefault(data)) {
        clearData()
        setStorageNote(null)
        return
      }
      const r = saveData(data)
      setStorageNote(r === 'failed' ? "This browser doesn't allow saving, so your inputs will be lost when you close the page." : null)
    }, 300)
    return () => clearTimeout(t)
  }, [data])

  // New screen: start at the top and move focus to its heading (for screen readers).
  const first = useRef(true)
  const viewKey = hashFor(view) + (view.editing ? '-edit' : '')
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
    if (first.current) {
      first.current = false
      return
    }
    document.querySelector<HTMLElement>('[data-step-heading]')?.focus({ preventScroll: true })
  }, [viewKey])

  // Keyboard closed again on Step 2: back to the top, where the whole step fits.
  const wasCompact = useRef(false)
  useEffect(() => {
    if (wasCompact.current && !compact) scrollRef.current?.scrollTo({ top: 0 })
    wasCompact.current = compact
  }, [compact])

  async function handleSave() {
    setSaveError(null)
    setSaving(true)
    try {
      const file = await wp.getFile()
      // iPhone: share sheet with only the image → "Save Image" puts it in Photos.
      // Android's share sheet has no reliable "save" target, so it (and computers) download instead.
      const outcome = await saveImage(file, platform === 'ios')
      setSaveOutcome(outcome)
      // Always move on, also after a cancel (iOS can report one after a successful save). From "Save again" on the
      // post-save screen itself, stay there.
      if (!view.done) go(viewAfterSave())
    } catch {
      setSaveError("We couldn't create the image. Try again.")
    } finally {
      setSaving(false)
    }
  }

  function resetData() {
    clearData()
    setData(DEFAULTS)
    setSaveError(null)
    setStorageNote(null)
  }

  // QR contrast gate: a hint below 4.5:1, Save blocked below 3:1 (DESIGN.md, "Client decision").
  const gate = qrGate(wp.result?.qrContrast ?? theme.contrast)

  const step = view.step
  const description = [
    `Wallpaper preview, ${W} by ${H} pixels`,
    shown.name.trim() && `name: ${shown.name.trim()}`,
    shown.title.trim() && `title: ${shown.title.trim()}`,
    shown.company.trim() && `company: ${shown.company.trim()}`,
    qr ? `QR code for ${qr}` : 'QR code placeholder',
  ]
    .filter(Boolean)
    .join(', ')

  const phone = (displayWidth: number, opts: { overlay?: boolean; guides?: boolean; radius?: number; ring?: boolean } = {}) => (
    <PhoneFrame
      source={wp.canvas}
      version={wp.version}
      width={W}
      height={H}
      displayWidth={displayWidth}
      textColor={wp.result?.textColor ?? theme.text}
      light={wp.result?.light ?? theme.light}
      description={description}
      {...opts}
    />
  )

  // About you: only the content block (plus a margin of 6 % of the width), from the real rendered wallpaper.
  const contentCrop = (() => {
    const r = wp.result
    if (!r) return null
    const tile = r.qrRatio * W
    const m = W * 0.06
    const top = Math.max(0, r.contentTop - m)
    return { x: Math.max(0, (W - tile) / 2 - m), y: top, w: Math.min(W, tile + 2 * m), h: Math.min(H - top, r.contentBottom - r.contentTop + 2 * m) }
  })()

  // Summary rows on the Save step; only the link row shows its current value.
  const linkName = normalizeLinkedIn(data.url)
  const rows: SummaryRow[] = [
    { label: 'LinkedIn profile URL', step: 1, value: linkName.ok ? `linkedin.com/in/${linkName.name}` : 'Not added' },
    { label: 'Profile details', step: 2 },
    { label: 'Background', step: 3 },
  ]

  let screen
  if (step === 0) {
    screen = (
      <Welcome
        notice={deletedNotice ? 'Your data was deleted from this browser.' : null}
        onStart={() => {
          setDeletedNotice(false)
          go({ step: 1 })
        }}
      />
    )
  } else if (step === 1) {
    screen = <StepLink url={data.url} onUrlChange={(url) => update({ url })} attempt={linkAttempt} />
  } else if (step === 2) {
    screen = (
      <StepAbout
        name={data.name}
        title={data.title}
        company={data.company}
        qrOnly={data.qrOnly}
        onChange={update}
        compact={compact}
        previewRatio={contentCrop && contentCrop.w / contentCrop.h}
        preview={(maxHeight) => <ContentPreview source={wp.canvas} version={wp.version} crop={contentCrop} description={description} maxHeight={maxHeight} />}
        onEnlarge={setEnlarged}
      />
    )
  } else if (step === 3) {
    screen = (
      <StepBackground
        value={data.bg}
        gradient={data.gradient}
        onChange={(bg) => update({ bg })}
        onGradientChange={(gradient, bg) => update({ gradient, bg })}
        qrMarkSkipped={!!wp.result?.markSkipped}
        qrGate={gate}
        preview={(h) => phone((h * W) / H)}
        previewMaxHeight={(PREVIEW_WIDTH.background * H) / W}
      />
    )
  } else if (view.done) {
    screen = <SaveTutorial platform={platform} outcome={saveOutcome} onSaveAgain={handleSave} saving={saving} />
  } else {
    screen = (
      <StepReview
        // The lock screen (date, clock, buttons) is always shown; no guides.
        preview={phone(PREVIEW_WIDTH.save, { overlay: true })}
        rows={rows}
        onEdit={(s) => go({ step: s, editing: true })}
        notice={
          <>
            {wp.result?.overflow && (
              <p role="status" className="rounded-btn border border-action p-3 text-[14px] leading-[1.4]">
                Your details are a bit long for this screen and may touch the clock. Try a shorter title.
              </p>
            )}
            {gate !== 'ok' && (
              <p role="status" className="rounded-btn border border-danger p-3 text-[14px] leading-[1.4]">
                {gate === 'block'
                  ? 'This background makes the QR code too hard to scan, so it can’t be saved. Pick a lighter or darker color.'
                  : 'This background makes the QR hard to scan. Try a lighter or darker color.'}
              </p>
            )}
          </>
        }
        error={
          saveError && (
            <p role="alert" className="text-[14px] font-medium text-danger">
              {saveError}
            </p>
          )
        }
        storageNote={storageNote}
        onDelete={() => {
          resetData()
          setDeletedNotice(true)
          go({ step: 0 })
        }}
      />
    )
  }

  // Bottom bar. Next and Done are never disabled: without a valid link, Step 1 shows why instead of moving on.
  const canContinue = step === 0 || stepComplete(step as Step, data)
  const orExplain = (proceed: () => void) => () => (canContinue ? proceed() : setLinkAttempt((n) => n + 1))
  let bar
  if (view.editing) {
    bar = (
      <button type="button" className={`${buttonPrimary} flex-1`} onClick={orExplain(back)}>
        Done
      </button>
    )
  } else if (view.done) {
    bar = <SaveTutorialBar platform={platform} outcome={saveOutcome} onMakeAnother={() => go({ step: 1 })} />
  } else if (step === 1) {
    // The first step has no Back: Next alone, full width.
    bar = (
      <button type="button" className={`${buttonPrimary} flex-1`} onClick={orExplain(() => go({ step: 2 }))}>
        Next
      </button>
    )
  } else {
    bar = (
      <>
        <button type="button" className={`${buttonSecondary} w-[38%] shrink-0`} onClick={back}>
          Back
        </button>
        {step === LAST_STEP ? (
          <button type="button" className={`${buttonPrimary} flex-1`} onClick={handleSave} disabled={saving || !qr || gate === 'block'}>
            {saving ? 'Preparing…' : 'Save'}
          </button>
        ) : (
          <button type="button" className={`${buttonPrimary} flex-1`} onClick={orExplain(() => go({ step: (step + 1) as Step }))}>
            Next
          </button>
        )}
      </>
    )
  }

  const progress = progressFor(view)
  const shellStyle = { top: 'var(--app-top, 0px)', height: 'var(--app-h, 100dvh)' }

  // Welcome is a full screen of its own: no progress bar, no bottom bar.
  if (step === 0) {
    return (
      <div className="fixed inset-x-0" style={shellStyle}>
        <div key={viewKey} className={`h-full ${direction === 'back' ? 'step-back' : 'step-forward'}`}>
          {screen}
        </div>
      </div>
    )
  }

  return (
    // Full-width shell (divider and scroll area reach the screen edges); content sits in a 480 px column.
    <div className="fixed inset-x-0 flex flex-col" style={shellStyle}>
      {/* Same label and bar on every step and on the save screen ("Final step", full bar). Compact (Step 2, keyboard
          open): the label and bar collapse; a little top room stays. */}
      <header
        className={`mx-auto w-full max-w-[480px] shrink-0 px-5 transition-[padding] duration-150 ease-out motion-reduce:transition-none ${compact ? 'pt-[max(8px,env(safe-area-inset-top))]' : 'pt-[max(20px,calc(env(safe-area-inset-top)+8px))]'}`}
      >
        <div className={collapsible(compact)} inert={compact}>
          <div className="flex min-h-0 flex-col gap-1.5 overflow-hidden pb-3.5">
            <p className={stepLabel}>{progress.label}</p>
            <div
              role="progressbar"
              aria-label="Progress"
              aria-valuemin={0}
              aria-valuemax={PROGRESS_TOTAL}
              aria-valuenow={progress.now}
              aria-valuetext={progress.final ? progress.label : undefined}
              className="h-1 shrink-0 overflow-hidden rounded-[2px] bg-track"
            >
              <div className="h-full bg-action transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(progress.now / PROGRESS_TOTAL) * 100}%` }} />
            </div>
          </div>
        </div>
      </header>

      <main
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-x-clip overflow-y-auto overscroll-contain"
        // Step 2: a tap on the empty background (not a field, label or control) closes the keyboard.
        onPointerDown={
          step === 2
            ? (e) => {
                if ((e.target as Element).closest('input, textarea, label, button, a, [role="switch"]')) return
                const active = document.activeElement
                if (active instanceof HTMLElement && active.matches('input, textarea')) active.blur()
              }
            : undefined
        }
      >
        {/* flow-root keeps a child's top margin inside, so short steps don't scroll by a few px. */}
        <div key={viewKey} className={`mx-auto flow-root min-h-full max-w-[480px] px-5 ${direction === 'back' ? 'step-back' : 'step-forward'}`}>
          {screen}
        </div>
      </main>

      <footer className={`shrink-0 border-t bg-page ${compact ? 'border-transparent' : 'border-track'} ${collapsible(compact)}`} inert={compact}>
        <div className="min-h-0 overflow-hidden">
          <div className="mx-auto flex max-w-[480px] gap-2.5 px-5 pt-3 pb-[max(26px,env(safe-area-inset-bottom))]">{bar}</div>
        </div>
      </footer>
      {/* The same phone preview as Step 4 (clock, date and buttons), as large as fits. */}
      {enlarged && step === 2 && <PreviewDialog aspect={W / H} preview={(w) => phone(w, { overlay: true })} onClosed={closeEnlarged} returnTo={enlarged} />}
    </div>
  )
}
