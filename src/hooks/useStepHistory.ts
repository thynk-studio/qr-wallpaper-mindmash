import { useCallback, useEffect, useRef, useState } from 'react'
import { hashFor, initialView, isView, parseHash, resolveView, type FlowData, type NavigationType, type View } from '../lib/flow'

export type Direction = 'forward' | 'back'

/**
 * One browser history entry per screen, so the browser back button and the iOS
 * swipe-back gesture move between steps instead of leaving the app.
 * Reloading (and Back or Forward into the page) keeps the current screen (history.state and the URL hash survive).
 * A fresh open always starts at Welcome, whatever the hash and the saved data (initialView in flow.ts).
 */
export function useStepHistory(data: FlowData) {
  const dataRef = useRef(data)
  dataRef.current = data

  // Decided once, on the first render: a fresh open starts at Welcome (see initialView).
  const [start] = useState(() => {
    const entry = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
    return initialView({ navType: (entry?.type as NavigationType) ?? null, state: window.history.state, hash: window.location.hash, data })
  })
  const [view, setView] = useState<View>(start.view)
  const [direction, setDirection] = useState<Direction>('forward')
  const viewRef = useRef(view)
  viewRef.current = view

  // First load. A fresh open: Welcome, with the plain link in the address bar (the hash removed). Otherwise, without our
  // own history state (a reload of a #step link): build the entries behind the current step, so "back" walks through
  // the steps.
  useEffect(() => {
    // Welcome's own entry keeps the plain link; steps keep their hash.
    const urlFor = (v: View) => (v.step === 0 ? window.location.pathname + window.location.search : hashFor(v))
    const existing = window.history.state
    if (start.clearHash) {
      // React may run this twice in development: the second time the entry is already Welcome's.
      window.history.replaceState({ step: 0, idx: 0 }, '', urlFor({ step: 0 }))
      setView({ step: 0, idx: 0 })
      return
    }
    if (isView(existing)) {
      // Reload, or React running this twice in development: keep the entry's position.
      const v = { ...resolveView(existing, dataRef.current), idx: existing.idx ?? 0 }
      window.history.replaceState(v, '', hashFor(v))
      setView(v)
      return
    }
    const target = view
    window.history.replaceState({ step: 0, idx: 0 }, '', urlFor({ step: 0 }))
    for (let s = 1; s <= target.step; s++) {
      const v: View = s === target.step ? { ...target, idx: s } : { step: s as View['step'], idx: s }
      window.history.pushState(v, '', hashFor(v))
    }
    const finalView = { ...target, idx: target.step }
    setView(finalView)
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const next = resolveView(isView(e.state) ? e.state : { ...parseHash(window.location.hash), idx: 0 }, dataRef.current)
      setDirection(next.step < viewRef.current.step || (viewRef.current.done && !next.done) ? 'back' : 'forward')
      setView(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** Opens a screen as a new history entry. */
  const go = useCallback((next: View) => {
    const v = { ...next, idx: (viewRef.current.idx ?? 0) + 1 }
    window.history.pushState(v, '', hashFor(v))
    setDirection(v.step < viewRef.current.step ? 'back' : 'forward')
    setView(v)
  }, [])

  /** Like the browser back button. Falls back to the previous step if there is no entry to go back to. */
  const back = useCallback(() => {
    if ((viewRef.current.idx ?? 0) > 0) {
      window.history.back()
      return
    }
    const prev = { step: Math.max(0, viewRef.current.step - 1) as View['step'], idx: 0 }
    window.history.replaceState(prev, '', hashFor(prev))
    setDirection('back')
    setView(prev)
  }, [])

  return { view, direction, go, back }
}
