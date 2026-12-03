import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { immediateRedraw, lockedDraw as completedLockedDraw } from './helpers/flowFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const onSlide = (state, id) => ({ ...state, slideIndex: slides.findIndex((slide) => slide.id === id), beat: 2 })
const oldTimeout = (state) => ({
  type: 'AUTO_OPEN_WINNER',
  slideId: slides[state.slideIndex].id,
  beat: state.beat,
  expectedState: state,
})

function lockedDraw() {
  return completedLockedDraw()
}

test('waiting beyond the old countdown never docks or opens any pending prize without manual Next', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const locked = lockedDraw()
  for (const initial of [onSlide(createDrawState(), 'amazon'), onSlide(immediateRedraw(), 'redraw-amazon'), onSlide(locked, 'finale-grand')]) {
    let state = initial
    const stale = oldTimeout(initial)
    // Simulate callbacks left over from the removed automatic countdown.
    setTimeout(() => { state = drawReducer(state, stale) }, 15000)
    setTimeout(() => { state = drawReducer(state, stale) }, 60000)
    t.mock.timers.tick(14999)
    assert.equal(state, initial)
    t.mock.timers.tick(1)
    assert.equal(state, initial, 'The former 15-second action no longer starts the sequence')
    t.mock.timers.tick(45000)
    assert.equal(state, initial)
    assert.equal(state.dialog, null)
    assert.equal(state.winnerEntryPending, null)
    const docking = dispatch(state, 'NEXT')
    assert.equal(docking.winnerEntryPending.slideId, slides[state.slideIndex].id)
    assert.equal(docking.dialog, null, 'Manual Next starts docking before number entry')
    assert.equal(docking.winners, initial.winners)
    assert.equal(docking.finale, initial.finale)
  }
})

test('late automatic callbacks cannot fast-forward a manual docking transition or reopen a cancelled selector', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const initial = onSlide(createDrawState(), 'amazon')
  const stale = oldTimeout(initial)
  let state = dispatch(initial, 'NEXT')
  const transition = state.winnerEntryPending
  const docking = state
  setTimeout(() => { state = drawReducer(state, stale) }, 15000)
  t.mock.timers.tick(60000)
  assert.equal(state, docking)
  assert.equal(state.winnerEntryPending, transition)
  assert.equal(dispatch(state, 'NEXT'), state)

  state = dispatch(state, 'COMPLETE_WINNER_ENTRY', { expectedTransition: transition })
  assert.equal(state.dialog, 'amazon')
  state = dispatch(state, 'CLOSE_WINNER')
  const cancelled = state
  setTimeout(() => { state = drawReducer(state, stale) }, 15000)
  t.mock.timers.tick(60000)
  assert.equal(state, cancelled)
  assert.equal(state.dialog, null)
  assert.equal(state.winnerEntryPending, null)
  assert.ok(dispatch(state, 'NEXT').winnerEntryPending, 'The host may explicitly start entry again')
})
