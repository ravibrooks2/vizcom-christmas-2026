import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { createDrawState, getDrawView, validateWinner, winnerFor } from '../src/features/draw/model/drawState.js'
import { dispatch, currentSlide, onSlide, immediateRedraw, returnedDraw, lockedDraw } from './helpers/flowFixtures.js'

const slideById = (id) => slides.find(({ id: candidate }) => candidate === id)

test('immediate replacement displays as the prize recipient while preserving original risk eligibility', () => {
  const state = returnedDraw()
  assert.equal(state.finale.locked, false)
  assert.equal(winnerFor(slideById('amazon'), state), '11')
  assert.equal(winnerFor(slideById('redraw-amazon'), state), '11')
  assert.equal(winnerFor(slideById('rm-williams'), state), '02')
  assert.equal(state.winners.amazon, '01')
  assert.equal(state.finale.originalWinners.amazon, '01')
  assert.deepEqual(getDrawView(state).entries.map(({ number }) => number), ['01'])
  assert.equal(getDrawView(onSlide(state, 'amazon', 4)).winnerStatus, 'keep')
  const locked = dispatch(state, 'LOCK_CHOICES')
  assert.equal(validateWinner(slideById('finale-grand'), '01', locked).ok, true)
  assert.equal(validateWinner(slideById('finale-grand'), '11', locked).ok, false)
  assert.equal(validateWinner(slideById('amazon'), '11', locked).ok, false)
})

test('pre-lock replacement awards persist and revisit as completed recipients without replaying spotlight', () => {
  const awarded = returnedDraw()
  const restored = createDrawState(JSON.parse(JSON.stringify(awarded)))
  assert.deepEqual(restored.finale, awarded.finale)
  let state = onSlide(restored, 'mystery-grand-prize', 1)
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'lets-begin')
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'outcome-amazon')
  assert.equal(state.beat, 0)
  assert.equal(getDrawView(state).decision.choice, 'enter')
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'redraw-amazon')
  assert.equal(state.beat, 3)
  assert.equal(getDrawView(state).winner, '11')
  assert.equal(getDrawView(state).winnerSpotlight, false)
  assert.equal(getDrawView(state).winnerCelebration, true)
  assert.equal(state.freshWinnerReveal, null)
  assert.equal(state.winnerDockPending, null)
  const history = state.winners
  const finale = state.finale
  state = dispatch(dispatch(state, 'BACK'), 'NEXT')
  assert.equal(currentSlide(state).id, 'redraw-amazon')
  assert.equal(getDrawView(state).winner, '11')
  assert.equal(state.winners, history)
  assert.equal(state.finale, finale)
})

test('locked original map remains authoritative if independently saved winner data changed', () => {
  const awarded = lockedDraw()
  const restored = createDrawState({ winners: { ...awarded.winners, amazon: '65' }, finale: awarded.finale })
  assert.equal(restored.winners.amazon, '01')
  assert.equal(winnerFor(slideById('amazon'), restored), '11')
})

test('a prize with no redraw or an invalid saved recipient retains its original display', () => {
  const selected = immediateRedraw()
  assert.equal(winnerFor(slideById('amazon'), selected), '01')
  for (const state of [
    { ...selected, finale: { ...selected.finale, selections: {}, replacements: { amazon: '11' } } },
    { ...selected, finale: { ...selected.finale, replacements: { amazon: '66' } } },
    { ...selected, finale: { ...selected.finale, replacements: { amazon: '02' } } },
  ]) assert.equal(winnerFor(slideById('amazon'), state), '01')
  const kept = createDrawState({ winners: { amazon: '01' }, finale: { version: 1, selections: {},
    decisions: { amazon: { number: '01', choice: 'keep' } }, replacements: { amazon: '11' } } })
  assert.equal(winnerFor(slideById('amazon'), kept), '01')
})

test('a recorded replacement cannot be edited or cleared while reviewing the slide', () => {
  const awarded = returnedDraw()
  const refused = dispatch(awarded, 'OPEN_WINNER')
  assert.equal(refused.dialog, null)
  assert.match(refused.message, /final/)
  assert.equal(validateWinner(slideById('redraw-amazon'), '12', awarded).ok, false)
  const forgedDialog = { ...awarded, dialog: 'redraw-amazon' }
  assert.deepEqual(dispatch(forgedDialog, 'CLEAR_WINNER').finale, awarded.finale)
})
