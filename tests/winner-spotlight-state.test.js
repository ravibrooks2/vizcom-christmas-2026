import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { createDrawState, getDrawView } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'
import { dispatch, currentSlide, onSlide, openEntry, announceEntry, pendingRoundCases } from './helpers/flowFixtures.js'

const grandRound = () => pendingRoundCases().find(({ id }) => id === 'finale-grand')
const awardedGrand = () => {
  const { state, id, number } = grandRound()
  return announceEntry(openEntry(state, id, number))
}

test('original selections remain neutral and Next starts their decision without a winner celebration', () => {
  const centered = announceEntry(openEntry(createDrawState(), 'amazon', '42'))
  assert.equal(centered.beat, 3)
  assert.equal(getDrawView(centered).winnerStatus, 'pending')
  assert.equal(getDrawView(centered).winnerSpotlight, true)
  assert.equal(getDrawView(centered).winnerCelebration, false)
  const decision = dispatch(centered, 'NEXT')
  assert.equal(currentSlide(decision).id, 'decision-amazon')
  assert.equal(decision.winnerDockPending, null)
  assert.equal(getDrawView(decision).decision.running, true)
})

test('Grand Prize celebration continues to results and Back restores the same centered winner', () => {
  const centered = awardedGrand()
  assert.equal(centered.beat, 3)
  assert.equal(getDrawView(centered).winnerCelebration, true)
  assert.equal(getDrawView(centered).winnerSpotlight, false)
  assert.equal(getDrawView(centered).winnerStatus, 'keep')
  assert.equal(dispatch(centered, 'AUTO_REVEAL', { slideId: 'finale-grand', beat: 3, expectedState: centered }), centered)
  const results = dispatch(centered, 'NEXT')
  assert.equal(currentSlide(results).id, 'finale-results')
  assert.equal(results.winnerDockPending, null)
  assert.equal(results.freshWinnerReveal, null)
  assert.equal(results.finale, centered.finale)
  const revisited = dispatch(results, 'BACK')
  assert.equal(currentSlide(revisited).id, 'finale-grand')
  assert.equal(revisited.beat, 3)
  assert.equal(getDrawView(revisited).winnerCelebration, true)
  assert.equal(getDrawView(revisited).winnerSpotlight, false)
  assert.equal(revisited.freshWinnerReveal, null)
  assert.equal(revisited.winnerDockPending, null)
  assert.equal(getDrawView(revisited).winner, centered.finale.grandWinner)
  assert.equal(currentSlide(dispatch(revisited, 'NEXT')).id, 'finale-results')
})

test('every redraw celebration continues directly and Back restores it without a paired winner beat', () => {
  const following = ['rm-williams', 'mandoon-estate', 'coles-myer', 'the-iconic', 'barbaro-butchers', 'delonghi-coffee', 'intermission']
  prizes.forEach(({ id }, index) => {
    // Only this round is completed; the following prize is still waiting for its draw.
    const initial = createDrawState(confirmedSavedDraw({ [id]: '01' }, { [id]: '01' }))
    const celebrated = announceEntry(openEntry(initial, `redraw-${id}`, '11'))
    assert.equal(celebrated.beat, 3)
    assert.equal(getDrawView(celebrated).winnerStatus, 'keep')
    assert.equal(getDrawView(celebrated).winnerCelebration, true)
    assert.equal(getDrawView(celebrated).winnerSpotlight, false)
    assert.equal(celebrated.winnerDockPending, null)
    const continued = dispatch(celebrated, 'NEXT')
    assert.equal(currentSlide(continued).id, following[index])
    assert.equal(continued.winnerDockPending, null)
    assert.equal(continued.freshWinnerReveal, null)
    assert.equal(continued.finale, celebrated.finale)
    const revisited = dispatch(continued, 'BACK')
    assert.equal(currentSlide(revisited).id, `redraw-${id}`)
    assert.equal(revisited.beat, 3)
    assert.equal(getDrawView(revisited).winnerCelebration, true)
    assert.equal(getDrawView(revisited).winnerSpotlight, false)
    assert.equal(revisited.winnerDockPending, null)
    assert.equal(currentSlide(dispatch(revisited, 'NEXT')).id, following[index])
  })
})

test('legacy original prize positions celebrate only real prize recipients', () => {
  for (const { id } of prizes) {
    const keeper = createDrawState(confirmedSavedDraw({ [id]: '01' }))
    assert.equal(getDrawView(onSlide(keeper, id, 3)).winnerCelebration, true)
    assert.equal(getDrawView(onSlide(keeper, id, 4)).winnerCelebration, true)
    assert.equal(getDrawView(onSlide(keeper, id, 2)).winnerCelebration, false)
    assert.equal(getDrawView(onSlide(keeper, id, 3)).winnerSpotlight, false)

    const entrant = createDrawState(confirmedSavedDraw({ [id]: '01' }, { [id]: '01' }))
    assert.equal(getDrawView(onSlide(entrant, id, 4)).winnerCelebration, false)
    const replacement = announceEntry(openEntry(entrant, `redraw-${id}`, '11'))
    assert.equal(getDrawView(onSlide(replacement, id, 4)).winnerCelebration, true)
    assert.equal(getDrawView(onSlide(replacement, id, 4)).winner, '11')
  }
})

test('holding preserves the centered award and navigation resumes without docking', () => {
  const centered = awardedGrand()
  const held = dispatch(centered, 'TOGGLE_HOLDING')
  assert.equal(getDrawView(held).winnerCelebration, true)
  assert.equal(getDrawView(held).winnerSpotlight, false)
  assert.equal(dispatch(held, 'NEXT'), held)
  assert.equal(dispatch(held, 'BACK'), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(getDrawView(resumed).winnerCelebration, true)
  assert.equal(resumed.finale, centered.finale)
  assert.equal(currentSlide(dispatch(resumed, 'NEXT')).id, 'finale-results')
  assert.equal(dispatch(resumed, 'NEXT').winnerDockPending, null)
})

test('obsolete docking completions cannot change an award or a revisited celebration', () => {
  const centered = awardedGrand()
  const stale = { expectedTransition: { slideId: 'finale-grand', number: centered.finale.grandWinner, beat: 4 } }
  const revisited = dispatch(dispatch(centered, 'NEXT'), 'BACK')
  for (const state of [centered, revisited, dispatch(centered, 'TOGGLE_HOLDING'), onSlide(centered, 'finale-grand', 4)]) {
    assert.equal(dispatch(state, 'COMPLETE_WINNER_DOCK', stale), state)
    assert.equal(state.winnerDockPending, null)
  }
  const restored = createDrawState(JSON.parse(JSON.stringify(centered)))
  const restoredAward = onSlide(restored, 'finale-grand', 3)
  assert.equal(restored.winnerDockPending, null)
  assert.equal(restored.freshWinnerReveal, null)
  assert.equal(restored.finale.grandWinner, centered.finale.grandWinner)
  assert.equal(getDrawView(restoredAward).winnerCelebration, true)
  assert.equal(dispatch(restoredAward, 'COMPLETE_WINNER_DOCK', stale), restoredAward)
})
