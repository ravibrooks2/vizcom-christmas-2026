import test from 'node:test'
import assert from 'node:assert/strict'
import { navigationHint } from '../src/features/draw/model/navigationHint.js'
import { createDrawState, getDrawView } from '../src/features/draw/model/drawState.js'
import { dispatch, onSlide, returnedDraw, pendingRoundCases, openEntry, announceEntry } from './helpers/flowFixtures.js'

function hint(state) {
  const { slide, winner, isComplete } = getDrawView(state)
  return navigationHint({ state, slide, winner, isComplete })
}

test('the cinema hints use Space for playback and arrows for slide navigation', () => {
  const result = hint(onSlide(createDrawState(), 'rocky-video', 0))
  assert.match(result, /Space \/ P Play \/ pause.*→ Next.*← Back.*H Hold \/ resume/)
  assert.doesNotMatch(result, /Space Advance/)
})

test('an original candidate announces the decision clock and the decision advertises atomic TAKE/RISK shortcuts', () => {
  const candidate = onSlide(createDrawState({ winners: { amazon: '21' } }), 'amazon', 3)
  assert.match(hint(candidate), /Countdown running.*Continue to Take It or Risk It/)
  assert.doesNotMatch(hint(candidate), /Show prize and winner/)
  const decision = dispatch(candidate, 'NEXT')
  assert.match(hint(decision), /K \/ 1 TAKE IT/)
  assert.match(hint(decision), /R \/ 2 RISK IT/)
})

test('outcomes and contenders describe final decisions without offering toggles or edit shortcuts', () => {
  const outcome = dispatch(dispatch(onSlide(createDrawState({ winners: { amazon: '21' } }), 'amazon', 3), 'NEXT'), 'COMMIT_DECISION', { choice: 'keep' })
  assert.match(hint(outcome), /Decision confirmed/)
  const finalAward = returnedDraw()
  assert.match(hint(onSlide(finalAward, 'redraw-amazon', 4)), /Award is final/)
  const contenders = onSlide(finalAward, 'finale-choices', 0)
  for (const state of [contenders, dispatch(contenders, 'LOCK_CHOICES')]) {
    assert.match(hint(state), /Space \/ → Continue/)
    assert.doesNotMatch(hint(state), /Click|Confirm contenders|Toggle|reinstate|unlock/i)
  }
})

test('redraw celebration offers Continue without a second prize and winner reveal', () => {
  const celebrated = returnedDraw()
  for (const beat of [3, 4]) {
    const resultHint = hint(onSlide(celebrated, 'redraw-amazon', beat))
    assert.match(resultHint, /Redraw winner confirmed.*Continue/)
    assert.doesNotMatch(resultHint, /Show prize and winner|edit number/)
  }
})

test('Grand Prize and completed original award hints continue without a paired reveal or editing prompt', () => {
  const grand = pendingRoundCases().find(({ id }) => id === 'finale-grand')
  const awarded = announceEntry(openEntry(grand.state, grand.id, grand.number))
  const kept = dispatch(dispatch(onSlide(createDrawState({ winners: { amazon: '21' } }), 'amazon', 3), 'NEXT'),
    'COMMIT_DECISION', { choice: 'keep' })
  for (const state of [awarded, onSlide(kept, 'amazon', 3), onSlide(awarded, grand.id, 4)]) {
    assert.match(hint(state), /Winner confirmed.*Continue.*Award is final/)
    assert.doesNotMatch(hint(state), /Show prize and winner|Showing prize and winner|edit number|Start the 30-second/)
  }
})
