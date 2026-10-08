import { describe, expect, it } from 'vitest'
import { hashFor, isComplete, LAST_STEP, parseHash, progressFor, PROGRESS_TOTAL, qrContent, resolveStep, resolveView, stepComplete, viewAfterSave, type FlowData } from './flow'

const empty: FlowData = { url: '', name: '', title: '', company: '', bg: '#000000' }
const withLink = { ...empty, url: 'jane-doe' }
const complete = { ...withLink, name: 'Jane Doe' }

describe('qrContent', () => {
  it('builds the clean profile link from the name', () => {
    expect(qrContent(withLink)).toBe('https://www.linkedin.com/in/jane-doe')
  })
  it('is null without a valid LinkedIn link', () => {
    expect(qrContent({ ...empty, url: 'not a link' })).toBeNull()
  })
})

describe('step completion and navigation', () => {
  it('step 1 needs a valid LinkedIn link', () => {
    expect(stepComplete(1, empty)).toBe(false)
    expect(stepComplete(1, withLink)).toBe(true)
    expect(stepComplete(1, { ...empty, url: 'https://wa.me/4915112345678' })).toBe(false)
  })
  it('a returning visitor with a valid link is complete (name is optional)', () => {
    expect(isComplete(empty)).toBe(false)
    expect(isComplete(withLink)).toBe(true)
    expect(isComplete(complete)).toBe(true)
  })
  it('step 2 has no required fields', () => {
    expect(stepComplete(2, withLink)).toBe(true)
    expect(stepComplete(2, { ...withLink, name: '  ' })).toBe(true)
  })
  it('deep links cannot skip missing input', () => {
    expect(resolveStep(4, empty)).toBe(1)
    expect(resolveStep(3, withLink)).toBe(3)
    expect(resolveStep(3, complete)).toBe(3)
    expect(resolveStep(1, empty)).toBe(1)
    expect(resolveView({ step: 4, done: true, idx: 5 }, empty)).toEqual({ step: 1, idx: 5 })
  })
})

describe('hash round trip', () => {
  it.each([{ step: 0 }, { step: 1 }, { step: 3 }, { step: 4 }, { step: 4, done: true }] as const)('%o', (v) => {
    expect(parseHash(hashFor(v))).toEqual(v)
  })
  it('ignores unknown hashes', () => {
    expect(parseHash('#step-9')).toEqual({ step: 0 })
  })
})

describe('Step 1 needs a plausible profile name (isPlausibleProfileSlug)', () => {
  it.each([
    ['dan', true],
    ['da', false],
    ['daniela.kunkel', false],
    ['https://www.linkedin.com/in/daniela-kunkel/?utm=x', true],
  ])('%j → complete: %s', (url, ok) => {
    expect(stepComplete(1, { ...empty, url })).toBe(ok)
    expect(qrContent({ url }) !== null).toBe(ok)
  })
})

describe('progress label and bar', () => {
  it('Steps 1 to 4 are "Step n of 5", the bar at n/5', () => {
    expect(LAST_STEP).toBe(4)
    expect(PROGRESS_TOTAL).toBe(5)
    for (const step of [1, 2, 3, 4] as const) expect(progressFor({ step })).toEqual({ now: step, label: `Step ${step} of 5`, final: false })
    expect(progressFor({ step: 3, editing: true })).toEqual({ now: 3, label: 'Step 3 of 5', final: false })
  })
  it('the save screen is "Final step" with a full bar; its hash and view stay as they were', () => {
    expect(progressFor(viewAfterSave())).toEqual({ now: 5, label: 'Final step', final: true })
    expect(viewAfterSave()).toEqual({ step: 4, done: true })
    expect(hashFor(viewAfterSave())).toBe('#done')
    expect(parseHash('#done')).toEqual({ step: 4, done: true })
  })
})
