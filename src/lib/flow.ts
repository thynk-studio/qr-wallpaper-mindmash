import { isPlausibleProfileSlug, normalizeLinkedIn } from './linkedin'

/** 0 = Welcome, 1 = Link, 2 = About you, 3 = Background, 4 = Review and save. */
export type Step = 0 | 1 | 2 | 3 | 4
export const LAST_STEP = 4

/** One history entry per screen. `editing`: came from Review via "Edit". `done`: shown after saving. */
export type View = { step: Step; editing?: boolean; done?: boolean; idx?: number }

export type FlowData = {
  url: string
  name: string
  title: string
  company: string
  bg: string
}

/**
 * What the QR code encodes: the clean profile link https://www.linkedin.com/in/<name>, once the name is usable and
 * plausible (isPlausibleProfileSlug). The same rule decides whether Step 1 is complete.
 */
export function qrContent(d: Pick<FlowData, 'url'>): string | null {
  const r = normalizeLinkedIn(d.url)
  return r.ok && isPlausibleProfileSlug(d.url) ? r.url : null
}

/** Only the link is required; name, title and company are optional (a QR-only wallpaper is fine). */
export const stepComplete = (step: Step, d: FlowData): boolean => (step === 1 ? qrContent(d) !== null : true)

/** A requested step, moved back to the first incomplete one if earlier steps are missing. */
export function resolveStep(requested: Step, d: FlowData): Step {
  for (const s of [1, 2] as const) if (requested > s && !stepComplete(s, d)) return s
  return requested
}

/**
 * Where saving leads: always to the "Set it as your lock screen" screen, whatever the share sheet reported. iOS can
 * report a cancel (AbortError) even after "Save Image" worked, so a cancel must not keep people on the Save screen;
 * that screen shows a "Save again" button instead (see SaveTutorial).
 */
export const viewAfterSave = (): View => ({ step: LAST_STEP, done: true })

/** The progress bar counts the save screen as a fifth, final state: Steps 1 to 4 are "Step n of 5", then "Final step". */
export const PROGRESS_TOTAL = LAST_STEP + 1
export const progressFor = (v: View): { now: number; label: string; final: boolean } =>
  v.done ? { now: PROGRESS_TOTAL, label: 'Final step', final: true } : { now: v.step, label: `Step ${v.step} of ${PROGRESS_TOTAL}`, final: false }

export const hashFor = (v: View) => (v.step === 0 ? '#' : v.done ? '#done' : `#step-${v.step}`)

/** Reads a view from a URL hash (used on first load and when history.state is missing). */
export function parseHash(hash: string): View {
  if (hash === '#done') return { step: LAST_STEP, done: true }
  const m = hash.match(/^#step-([1-4])$/)
  return { step: m ? (Number(m[1]) as Step) : 0 }
}

export function isView(v: unknown): v is View {
  return !!v && typeof v === 'object' && typeof (v as View).step === 'number' && (v as View).step >= 0 && (v as View).step <= LAST_STEP
}

/** How the page was loaded (PerformanceNavigationTiming.type); null when the browser reports nothing. */
export type NavigationType = 'navigate' | 'reload' | 'back_forward' | 'prerender' | null

/**
 * The first view when the page loads. A fresh open (typed or tapped link, a new tab, or no navigation entry) always
 * starts at Welcome, whatever hash the URL has; the hash is then cleared (`clearHash`). A reload or Back/Forward into
 * the page keeps the step: the history entry's own view, or the one in the hash. Saved data never skips Welcome; it
 * only prefills the steps.
 */
export function initialView({ navType, state, hash, data }: { navType: NavigationType; state: unknown; hash: string; data: FlowData }): { view: View; clearHash: boolean } {
  if (navType === null || navType === 'navigate' || navType === 'prerender') return { view: { step: 0, idx: 0 }, clearHash: true }
  return { view: resolveView(isView(state) ? state : { ...parseHash(hash), idx: 0 }, data), clearHash: false }
}

/** A view that is allowed with the current data (can't open Review without a link, etc.). */
export function resolveView(v: View, d: FlowData): View {
  const step = resolveStep(v.step, d)
  return step === v.step ? v : { step, idx: v.idx }
}
