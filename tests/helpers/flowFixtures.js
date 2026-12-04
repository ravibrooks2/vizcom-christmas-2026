import assert from 'node:assert/strict'
import { prizes } from '../../src/data/prizes.js'
import { slides } from '../../src/data/slides.js'
import { createDrawState, drawReducer } from '../../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './decisionFixtures.js'

export const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
export const currentSlide = (state) => slides[state.slideIndex]
export const onSlide = (state, id, beat = 2) => ({ ...state, slideIndex: slides.findIndex(slide => slide.id === id), beat })
export const originals = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
export const immediateRedraw = () => createDrawState(confirmedSavedDraw(originals, { amazon: '01' }))
export function openEntry(state, id, value, beat = 2) {
  let entry = dispatch(onSlide(state, id, beat), 'OPEN_WINNER')
  if (entry.winnerEntryPending) entry = dispatch(entry, 'COMPLETE_WINNER_ENTRY', { expectedTransition: entry.winnerEntryPending })
  assert.equal(entry.dialog, id)
  return dispatch(entry, 'CHANGE_INPUT', { value })
}
export function announceEntry(entry) {
  const settling = dispatch(entry, 'START_WINNER_REVEAL')
  assert.ok(settling.winnerReveal, `Expected eligible number ${entry.input} on ${currentSlide(entry).id}`)
  return dispatch(settling, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal })
}
export const returnedDraw = () => announceEntry(openEntry(immediateRedraw(), 'redraw-amazon', '12'))
export const lockedDraw = () => dispatch(returnedDraw(), 'LOCK_CHOICES')
export const pendingRoundCases = () => [
  { state: createDrawState(), id: 'amazon', number: '42', previous: 'lets-begin' },
  { state: immediateRedraw(), id: 'redraw-amazon', number: '12', previous: 'outcome-amazon' },
  { state: lockedDraw(), id: 'finale-grand', number: '01', previous: 'finale-choices' },
]
