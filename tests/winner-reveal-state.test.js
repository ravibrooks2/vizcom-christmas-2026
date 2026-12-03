import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'

const amazonIndex = slides.findIndex((slide) => slide.id === 'amazon')
const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })

function entry(value = '42', saved = {}) {
  const state = { ...createDrawState(saved), slideIndex: amazonIndex, beat: 2 }
  const pending = dispatch(state, 'OPEN_WINNER')
  const opened = pending.winnerEntryPending
    ? dispatch(pending, 'COMPLETE_WINNER_ENTRY', { expectedTransition: pending.winnerEntryPending }) : pending
  return dispatch(opened, 'CHANGE_INPUT', { value })
}

test('Enter starts settling the validated two-digit number without awarding or closing entry', () => {
  const before = entry('5')
  const settling = dispatch(before, 'START_WINNER_REVEAL')
  assert.deepEqual(settling.winnerReveal, { slideId: 'amazon', number: '05', input: '5' })
  assert.equal(settling.input, '5', 'The actual field remains the presenter’s raw input')
  assert.equal(settling.dialog, 'amazon')
  assert.equal(settling.beat, 2)
  assert.equal(settling.winners, before.winners)
  assert.equal(settling.finale, before.finale)
  assert.equal(settling.winners.amazon, undefined)
  assert.equal(dispatch(settling, 'START_WINNER_REVEAL'), settling, 'Repeated Enter does not restart the animation')
})

test('invalid, unavailable, held, and mismatched entry cannot start settling', () => {
  const noEntry = createDrawState()
  assert.equal(dispatch(noEntry, 'START_WINNER_REVEAL'), noEntry)
  for (const invalid of [entry(''), entry('66'), entry('05', { winners: { 'rm-williams': '05' } })]) {
    assert.equal(dispatch(invalid, 'START_WINNER_REVEAL'), invalid)
  }
  const held = { ...entry(), holdingMode: 'placeholders' }
  assert.equal(dispatch(held, 'START_WINNER_REVEAL'), held)
  const mismatched = { ...entry(), slideIndex: 0 }
  assert.equal(dispatch(mismatched, 'START_WINNER_REVEAL'), mismatched)
})

test('a completed settle commits exactly the validated selected winner and clears the phase', () => {
  const settling = dispatch(entry('05'), 'START_WINNER_REVEAL')
  const announced = dispatch(settling, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal })
  assert.equal(announced.winners.amazon, '05')
  assert.equal(announced.dialog, null)
  assert.equal(announced.input, '')
  assert.equal(announced.winnerReveal, null)
  assert.equal(announced.beat, 3)
  assert.equal(dispatch(announced, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal }), announced,
    'A repeated completion cannot announce again')
})

test('editing cancels settling even when the entered digits do not change', () => {
  const settling = dispatch(entry(), 'START_WINNER_REVEAL')
  for (const value of ['42', '41', '']) {
    const edited = dispatch(settling, 'CHANGE_INPUT', { value })
    assert.equal(edited.winnerReveal, null)
    assert.equal(dispatch(edited, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal }), edited)
    assert.equal(edited.winners.amazon, undefined)
  }
})

test('closing, reopening, clearing, resetting, and navigation invalidate an old completion', () => {
  const settling = dispatch(entry(), 'START_WINNER_REVEAL')
  const oldReveal = settling.winnerReveal
  const cancelled = [
    dispatch(settling, 'CLOSE_WINNER'),
    dispatch(settling, 'OPEN_WINNER'),
    dispatch(settling, 'CLEAR_WINNER'),
    dispatch(settling, 'RESET'),
    dispatch(settling, 'HOME'),
    dispatch(settling, 'END'),
  ]
  for (const state of cancelled) {
    assert.equal(state.winnerReveal, null)
    assert.equal(dispatch(state, 'ANNOUNCE_WINNER', { expectedReveal: oldReveal }), state)
  }

  let reopened = dispatch(dispatch(settling, 'CLOSE_WINNER'), 'OPEN_WINNER')
  reopened = dispatch(reopened, 'COMPLETE_WINNER_ENTRY', { expectedTransition: reopened.winnerEntryPending })
  reopened = dispatch(reopened, 'CHANGE_INPUT', { value: '42' })
  reopened = dispatch(reopened, 'START_WINNER_REVEAL')
  assert.deepEqual(reopened.winnerReveal, oldReveal)
  assert.notEqual(reopened.winnerReveal, oldReveal, 'A new animation receives a fresh identity')
  assert.equal(dispatch(reopened, 'ANNOUNCE_WINNER', { expectedReveal: oldReveal }), reopened)
  assert.equal(dispatch(reopened, 'ANNOUNCE_WINNER', { expectedReveal: reopened.winnerReveal }).winners.amazon, '42')
})

test('a guarded completion cannot announce while the presentation is held', () => {
  const settling = dispatch(entry(), 'START_WINNER_REVEAL')
  const held = dispatch(settling, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal }), held)
})

test('the existing direct announce action remains available to draw rules and callers', () => {
  const announced = dispatch(entry('7'), 'ANNOUNCE_WINNER')
  assert.equal(announced.winners.amazon, '07')
  assert.equal(announced.dialog, null)
  assert.equal(announced.winnerReveal, null)
})
