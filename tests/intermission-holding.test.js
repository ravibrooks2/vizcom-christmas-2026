import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { prizes } from '../src/data/prizes.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { INTERMISSION_HOLDING_DELAY_MS, canStartIntermissionHolding } from '../src/features/draw/model/intermissionHolding.js'
import { scheduleIntermissionHolding } from '../src/features/draw/hooks/useIntermissionHolding.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const slideFor = (state) => slides[state.slideIndex]
const eligible = (state) => canStartIntermissionHolding(slideFor(state), state)
const holdingAction = (state) => ({
  type: 'AUTO_INTERMISSION_HOLDING',
  expectedState: state,
  slideId: slideFor(state).id,
  beat: state.beat,
})

function stateOn(id = 'intermission', beat = 2, saved = {}) {
  const slideIndex = slides.findIndex((slide) => slide.id === id)
  assert.notEqual(slideIndex, -1)
  return { ...createDrawState(saved), slideIndex, beat }
}

function fakeVisibility(hidden = false) {
  const visibility = new EventTarget()
  visibility.hidden = hidden
  visibility.setHidden = (value) => {
    visibility.hidden = value
    visibility.dispatchEvent(new Event('visibilitychange'))
  }
  return visibility
}

test('only the fully revealed breather slide schedules automatic illustrations', () => {
  assert.equal(INTERMISSION_HOLDING_DELAY_MS, 15000)
  assert.equal(createDrawState().intermissionHoldingStarted, false)
  for (const slide of slides) {
    const state = stateOn(slide.id, slide.lastBeat)
    assert.equal(eligible(state), slide.id === 'intermission', slide.id)
  }
  for (const beat of [0, 1, 3]) assert.equal(eligible(stateOn('intermission', beat)), false)
  const ready = stateOn()
  for (const busy of [
    { holdingMode: 'placeholders' },
    { holdingMode: 'photos' },
    { dialog: 'amazon' },
    { winnerEntryPending: { slideId: 'amazon' } },
    { winnerDockPending: { slideId: 'amazon' } },
    { winnerReveal: { slideId: 'amazon' } },
    { intermissionHoldingStarted: true },
  ]) assert.equal(eligible({ ...ready, ...busy }), false)
})

test('the intermission timer waits a full 15 seconds and fires only once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let starts = 0
  const cancel = scheduleIntermissionHolding(() => { starts += 1 }, fakeVisibility())
  t.after(cancel)
  t.mock.timers.tick(14999)
  assert.equal(starts, 0)
  t.mock.timers.tick(1)
  assert.equal(starts, 1)
  t.mock.timers.tick(60000)
  assert.equal(starts, 1)
})

test('the text fade allowance completes before the 15-second reading pause', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let starts = 0
  const cancel = scheduleIntermissionHolding(() => { starts += 1 }, fakeVisibility(), 650)
  t.after(cancel)
  t.mock.timers.tick(15649)
  assert.equal(starts, 0)
  t.mock.timers.tick(1)
  assert.equal(starts, 1)
})

test('hidden tabs wait and returning starts a fresh intermission pause', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility(true)
  let starts = 0
  const cancel = scheduleIntermissionHolding(() => { starts += 1 }, visibility)
  t.after(cancel)
  t.mock.timers.tick(60000)
  assert.equal(starts, 0)
  visibility.setHidden(false)
  t.mock.timers.tick(14999)
  visibility.setHidden(true)
  t.mock.timers.tick(60000)
  assert.equal(starts, 0)
  visibility.setHidden(false)
  t.mock.timers.tick(14999)
  assert.equal(starts, 0)
  t.mock.timers.tick(1)
  assert.equal(starts, 1)
})

test('cancelling the intermission timer removes both its timeout and visibility restart', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility()
  let starts = 0
  const cancel = scheduleIntermissionHolding(() => { starts += 1 }, visibility)
  t.mock.timers.tick(14999)
  cancel()
  visibility.setHidden(true)
  visibility.setHidden(false)
  t.mock.timers.tick(60000)
  assert.equal(starts, 0)
})

test('automatic holding preserves the slide, winners and finale and uses illustrations', () => {
  const winners = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
  const state = stateOn('intermission', 2, { winners })
  const holding = drawReducer(state, holdingAction(state))
  assert.equal(holding.holdingMode, 'placeholders')
  assert.equal(holding.intermissionHoldingStarted, true)
  assert.equal(holding.slideIndex, state.slideIndex)
  assert.equal(holding.beat, state.beat)
  assert.equal(holding.winners, state.winners)
  assert.equal(holding.finale, state.finale)
  assert.equal(eligible(holding), false)
})

test('automatic holding rejects mismatched, missing and stale timer context', () => {
  const ready = stateOn()
  const action = holdingAction(ready)
  for (const changed of [
    { ...action, expectedState: undefined },
    { ...action, expectedState: { ...ready } },
    { ...action, slideId: 'john-prize-winners' },
    { ...action, beat: 1 },
  ]) assert.equal(drawReducer(ready, changed), ready)

  const next = dispatch(ready, 'NEXT')
  const returned = dispatch(next, 'BACK')
  assert.equal(slideFor(returned).id, 'intermission')
  assert.equal(returned.beat, 2)
  assert.equal(eligible(returned), true)
  assert.equal(drawReducer(returned, action), returned, 'A fresh visit needs its own timer')
  const reset = dispatch(ready, 'RESET')
  assert.equal(drawReducer(reset, action), reset)

  for (const state of [stateOn('intermission', 1), stateOn('john-prize-winners'), stateOn('title', 1),
    { ...ready, holdingMode: 'placeholders' }, { ...ready, dialog: 'amazon' },
    { ...ready, intermissionHoldingStarted: true }]) {
    assert.equal(drawReducer(state, holdingAction(state)), state)
  }
})

test('resuming the automatic slideshow does not repeatedly reopen it on the same visit', () => {
  const ready = stateOn()
  const holding = drawReducer(ready, holdingAction(ready))
  const resumed = dispatch(holding, 'RESUME')
  assert.equal(resumed.holdingMode, null)
  assert.equal(resumed.intermissionHoldingStarted, true)
  assert.equal(eligible(resumed), false)
  assert.equal(drawReducer(resumed, holdingAction(resumed)), resumed)

  const earlierText = dispatch(resumed, 'BACK')
  assert.equal(earlierText.beat, 1)
  const completedText = dispatch(earlierText, 'NEXT')
  assert.equal(completedText.intermissionHoldingStarted, true)
  assert.equal(eligible(completedText), false)
  const next = dispatch(completedText, 'NEXT')
  assert.notEqual(slideFor(next).id, 'intermission')
  assert.equal(next.intermissionHoldingStarted, false)
  const revisited = dispatch(next, 'BACK')
  assert.equal(slideFor(revisited).id, 'intermission')
  assert.equal(eligible(revisited), true)
})

test('manually showing illustrations consumes this visit without changing other slides', () => {
  for (const beat of [0, 2]) {
    const state = stateOn('intermission', beat)
    const holding = dispatch(state, 'TOGGLE_HOLDING')
    assert.equal(holding.intermissionHoldingStarted, true)
    const resumed = dispatch(holding, 'TOGGLE_HOLDING')
    assert.equal(resumed.holdingMode, null)
    assert.equal(resumed.intermissionHoldingStarted, true)
    assert.equal(eligible(resumed), false)
  }
  const title = stateOn('title', 1)
  const holding = dispatch(title, 'TOGGLE_HOLDING')
  assert.equal(holding.holdingMode, 'placeholders')
  assert.equal(holding.intermissionHoldingStarted, false)
})
