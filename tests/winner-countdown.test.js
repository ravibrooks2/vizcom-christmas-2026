import test from 'node:test'
import assert from 'node:assert/strict'
import { createDrawState, getDrawView } from '../src/features/draw/model/drawState.js'
import { dispatch, currentSlide, openEntry, announceEntry, pendingRoundCases } from './helpers/flowFixtures.js'

const originalCandidate = () => announceEntry(openEntry(createDrawState(), 'amazon', '42'))
const roundFor = (state) => state.decisionRounds.amazon
const tick = (state, elapsedMs, expectedTimer = roundFor(state)?.token) =>
  dispatch(state, 'TICK_DECISION_TIMER', { elapsedMs, expectedTimer })

test('announcing an original lucky draw contestant starts the visible 30-second choice countdown', () => {
  const state = originalCandidate()
  assert.equal(currentSlide(state).id, 'amazon')
  assert.equal(getDrawView(state).winnerSpotlight, true)
  assert.equal(getDrawView(state).decision.number, '42')
  assert.equal(getDrawView(state).decision.remainingMs, 30_000)
  assert.equal(getDrawView(state).decision.running, true)
  assert.ok(roundFor(state).token)
  assert.equal(getDrawView(tick(state, 1250)).decision.remainingMs, 28_750)
  assert.deepEqual(state.finale.decisions, {})
})

test('winner and Take It or Risk It slides share one countdown through forward and back navigation', () => {
  const candidate = tick(originalCandidate(), 6250)
  const token = roundFor(candidate).token
  const decision = dispatch(candidate, 'NEXT')
  assert.equal(currentSlide(decision).id, 'decision-amazon')
  assert.equal(getDrawView(decision).decision.remainingMs, 23_750)
  assert.equal(roundFor(decision).token, token)
  const elapsedDecision = tick(decision, 500)
  const returned = dispatch(elapsedDecision, 'BACK')
  assert.equal(currentSlide(returned).id, 'amazon')
  assert.equal(getDrawView(returned).winnerSpotlight, true)
  assert.equal(getDrawView(returned).decision.remainingMs, 23_250)
  assert.equal(getDrawView(returned).decision.running, true)
  assert.equal(roundFor(returned).token, token)
  assert.equal(getDrawView(tick(returned, 750)).decision.remainingMs, 22_500)
})

test('leaving the winner and decision slides pauses time and rejects the old timer when revisited', () => {
  for (const navigation of ['BACK', 'HOME']) {
    const candidate = tick(originalCandidate(), 6000)
    const token = roundFor(candidate).token
    let away = dispatch(candidate, navigation)
    assert.notEqual(currentSlide(away).id, 'amazon')
    assert.equal(roundFor(away).remainingMs, 24_000)
    assert.equal(roundFor(away).running, false)
    assert.equal(roundFor(away).token, null)
    assert.equal(tick(away, 5000, token), away)

    for (let moves = 0; currentSlide(away).id !== 'amazon' && moves < 20; moves += 1) {
      away = dispatch(away, 'NEXT')
    }
    assert.equal(currentSlide(away).id, 'amazon')
    assert.equal(getDrawView(away).decision.remainingMs, 24_000)
    assert.equal(getDrawView(away).decision.running, true)
    assert.notEqual(roundFor(away).token, token)
    assert.equal(tick(away, 5000, token), away)
    assert.equal(getDrawView(tick(away, 1000)).decision.remainingMs, 23_000)
  }
})

test('the countdown expiring on the original winner slide forfeits and goes directly to its redraw', () => {
  const candidate = tick(originalCandidate(), 6000)
  const token = roundFor(candidate).token
  const expired = tick(candidate, 24_001)
  assert.equal(currentSlide(expired).id, 'redraw-amazon')
  assert.equal(expired.beat, 2)
  assert.equal(expired.dialog, null)
  assert.deepEqual(expired.finale.decisions.amazon, { number: '42', choice: 'forfeit' })
  assert.deepEqual(expired.finale.selections, {})
  assert.deepEqual(getDrawView(expired).entries, [])
  assert.equal(roundFor(expired).remainingMs, 0)
  assert.equal(roundFor(expired).running, false)
  assert.equal(tick(expired, 1000, token), expired)
})

test('holding and winner entry freeze the original winner countdown', () => {
  const candidate = tick(originalCandidate(), 3500)
  const held = dispatch(candidate, 'TOGGLE_HOLDING')
  assert.equal(tick(held, 5000), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(getDrawView(tick(resumed, 500)).decision.remainingMs, 26_000)

  const editing = dispatch(candidate, 'OPEN_WINNER')
  assert.equal(editing.dialog, 'amazon')
  assert.equal(tick(editing, 5000), editing)
  const revealing = dispatch(editing, 'START_WINNER_REVEAL')
  assert.ok(revealing.winnerReveal)
  assert.equal(tick(revealing, 5000), revealing)
  const closed = dispatch(editing, 'CLOSE_WINNER')
  assert.equal(getDrawView(tick(closed, 500)).decision.remainingMs, 26_000)
})

test('Take It and Risk It commits remain on the choice slide while the winner countdown runs', () => {
  const candidate = originalCandidate()
  for (const choice of ['keep', 'enter']) {
    assert.equal(dispatch(candidate, 'COMMIT_DECISION', { choice }), candidate)
    const decision = dispatch(candidate, 'NEXT')
    const committed = dispatch(decision, 'COMMIT_DECISION', { choice })
    assert.equal(currentSlide(committed).id, 'outcome-amazon')
    assert.deepEqual(committed.finale.decisions.amazon, { number: '42', choice })
  }
})

test('redraw and Grand Prize announcements keep their award flow without a decision countdown', () => {
  for (const { state, id, number } of pendingRoundCases().filter(({ id }) => id !== 'amazon')) {
    const awarded = announceEntry(openEntry(state, id, number))
    assert.equal(currentSlide(awarded).id, id)
    assert.equal(getDrawView(awarded).winnerCelebration, true)
    assert.equal(getDrawView(awarded).winnerSpotlight, false)
    assert.equal(getDrawView(awarded).decision, null)
    assert.ok(Object.values(awarded.decisionRounds).every((round) => !round.running && !round.token))
    assert.equal(dispatch(awarded, 'TICK_DECISION_TIMER', { elapsedMs: 30_000 }), awarded)
  }
})
