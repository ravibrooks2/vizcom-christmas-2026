import test from 'node:test'
import assert from 'node:assert/strict'
import { createDrawState, getDrawView } from '../src/features/draw/model/drawState.js'
import { dispatch, currentSlide, openEntry, announceEntry, pendingRoundCases } from './helpers/flowFixtures.js'

const originalWinner = () => announceEntry(openEntry(createDrawState(), 'amazon', '42'))
const roundFor = (state) => state.decisionRounds.amazon
const tick = (state, elapsedMs, expectedTimer = roundFor(state)?.token) =>
  dispatch(state, 'TICK_DECISION_TIMER', { elapsedMs, expectedTimer })

test('the original winner stays visible for 6999 active milliseconds and advances at 7000', () => {
  const announced = originalWinner()
  const token = roundFor(announced).token
  assert.equal(roundFor(announced).winnerSlideRemainingMs, 7000)
  const waiting = tick(announced, 6999)
  assert.equal(currentSlide(waiting).id, 'amazon')
  assert.equal(roundFor(waiting).winnerSlideRemainingMs, 1)
  assert.equal(getDrawView(waiting).decision.remainingMs, 23001)

  const advanced = tick(waiting, 1)
  assert.equal(currentSlide(advanced).id, 'decision-amazon')
  assert.equal(roundFor(advanced).winnerSlideRemainingMs, 0)
  assert.equal(getDrawView(advanced).decision.remainingMs, 23000)
  assert.equal(roundFor(advanced).token, token)
  assert.equal(getDrawView(advanced).decision.running, true)
  assert.deepEqual(advanced.finale.decisions, {})
})

test('manually advancing early cannot trigger a second advance when seven seconds elapse', () => {
  const early = tick(originalWinner(), 1500)
  const token = roundFor(early).token
  const manual = dispatch(early, 'NEXT')
  assert.equal(currentSlide(manual).id, 'decision-amazon')
  const sevenSeconds = tick(manual, 5500, token)
  assert.equal(currentSlide(sevenSeconds).id, 'decision-amazon')
  assert.equal(getDrawView(sevenSeconds).decision.remainingMs, 23000)
  assert.equal(roundFor(sevenSeconds).token, token)
  assert.deepEqual(sevenSeconds.finale.decisions, {})
  assert.equal(currentSlide(tick(sevenSeconds, 500)).id, 'decision-amazon')
})

test('holding freezes both the seven-second winner display and the shared decision countdown', () => {
  const showing = tick(originalWinner(), 3000)
  const held = dispatch(showing, 'TOGGLE_HOLDING')
  assert.equal(tick(held, 60000), held)
  assert.equal(roundFor(held).winnerSlideRemainingMs, 4000)
  assert.equal(roundFor(held).remainingMs, 27000)

  const resumed = tick(dispatch(held, 'RESUME'), 3999)
  assert.equal(currentSlide(resumed).id, 'amazon')
  assert.equal(roundFor(resumed).winnerSlideRemainingMs, 1)
  const advanced = tick(resumed, 1)
  assert.equal(currentSlide(advanced).id, 'decision-amazon')
  assert.equal(roundFor(advanced).remainingMs, 23000)
})

test('Back gives the original winner another seven-second display without resetting the choice countdown', () => {
  const deciding = tick(tick(originalWinner(), 7000), 1000)
  const token = roundFor(deciding).token
  const back = dispatch(deciding, 'BACK')
  assert.equal(currentSlide(back).id, 'amazon')
  assert.equal(roundFor(back).winnerSlideRemainingMs, 7000)
  assert.equal(roundFor(back).remainingMs, 22000)
  assert.equal(roundFor(back).token, token)

  const waiting = tick(back, 6999)
  assert.equal(currentSlide(waiting).id, 'amazon')
  assert.equal(roundFor(waiting).remainingMs, 15001)
  const advanced = tick(waiting, 1)
  assert.equal(currentSlide(advanced).id, 'decision-amazon')
  assert.equal(roundFor(advanced).remainingMs, 15000)
  assert.equal(roundFor(advanced).token, token)
})

test('redraw and Grand Prize winner celebrations never auto-advance after seven seconds', () => {
  for (const { state, id, number } of pendingRoundCases().filter(({ id }) => id !== 'amazon')) {
    const awarded = announceEntry(openEntry(state, id, number))
    assert.equal(getDrawView(awarded).winnerCelebration, true)
    const elapsed = dispatch(awarded, 'TICK_DECISION_TIMER', { elapsedMs: 7000 })
    assert.equal(elapsed, awarded)
    assert.equal(currentSlide(elapsed).id, id)
  }
})

test('a late callback accounts for all elapsed time and total expiry takes priority over auto-advance', () => {
  const delayed = tick(originalWinner(), 8500)
  assert.equal(currentSlide(delayed).id, 'decision-amazon')
  assert.equal(roundFor(delayed).remainingMs, 21500)
  assert.equal(roundFor(delayed).winnerSlideRemainingMs, 0)

  const original = originalWinner()
  const token = roundFor(original).token
  const expired = tick(original, 30001)
  assert.equal(currentSlide(expired).id, 'redraw-amazon')
  assert.equal(roundFor(expired).remainingMs, 0)
  assert.equal(roundFor(expired).running, false)
  assert.deepEqual(expired.finale.decisions.amazon, { number: '42', choice: 'forfeit' })
  assert.deepEqual(getDrawView(expired).entries, [])
  assert.equal(tick(expired, 7000, token), expired)
})
