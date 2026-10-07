import { useCallback, useEffect, useRef, useState } from 'react'
import { hashFor, isComplete, isView, LAST_STEP, parseHash, resolveView, type FlowData, type View } from '../lib/flow'

export type Direction = 'forward' | 'back'

/**
 * One browser history entry per screen, so the browser back button and the iOS
 * swipe-back gesture move between steps instead of leaving the app.
 * Reloading keeps the current screen (history.state and the URL hash survive a reload).
 * A fresh visit with complete saved data opens the Save screen, with the steps behind it in history.
 */
export function useStepHistory(data: FlowData) {
  const dataRef = useRef(data)
  dataRef.current = data

  const [view, setView] = useState<View>(() => {
    const fromState = isView(window.history.state) ? window.history.state : null
    const fromHash = parseHash(window.location.hash)
    const returning = !fromState && fromHash.step === 0 && isComplete(data)
    return resolveView(fromState ?? (returning ? { step: LAST_STEP, idx: 0 } : { ...fromHash, idx: 0 }), data)
  })
  const [direction, setDirection] = useState<Direction>('forward')
  const viewRef = useRef(view)
  viewRef.current = view

  // First load without our own history state (fresh visit or a shared #step link):
  // build the entries behind the current step, so "back" walks through the steps.
  useEffect(() => {
    const existing = window.history.state
    if (isView(existing)) {
      // Reload, or React running this twice in development: keep the entry's position.
      const v = { ...resolveView(existing, dataRef.current), idx: existing.idx ?? 0 }
      window.history.replaceState(v, '', hashFor(v))
      setView(v)
      return
    }
    const target = view
    window.history.replaceState({ step: 0, idx: 0 }, '', hashFor({ step: 0 }))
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
