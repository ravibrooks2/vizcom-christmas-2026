import test from 'node:test'
import assert from 'node:assert/strict'
import { createDrawState, getDrawView, winnerFor } from '../src/features/draw/model/drawState.js'
import { dispatch, currentSlide, onSlide, openEntry, announceEntry, pendingRoundCases } from './helpers/flowFixtures.js'

function assertEntryCancelled(state) {
  for (const key of ['dialog', 'winnerEntryPending', 'winnerDockPending', 'winnerReveal', 'freshWinnerReveal']) assert.equal(state[key], null, key)
  assert.equal(state.input, '')
}

test('Back cancels number entry and settling while preserving original, immediate redraw and grand awards', () => {
  for (const { state, id, number } of pendingRoundCases()) {
    const entry = openEntry(state, id, number)
    for (const before of [entry, dispatch(entry, 'START_WINNER_REVEAL')]) {
      const back = dispatch(before, 'BACK')
      assert.equal(currentSlide(back).id, id)
      assert.equal(back.beat, 2)
      assertEntryCancelled(back)
      assert.equal(back.winners, before.winners)
      assert.equal(back.finale, before.finale)
      assert.ok(!winnerFor(currentSlide(back), back))
      if (before.winnerReveal) assert.equal(dispatch(back, 'ANNOUNCE_WINNER', { expectedReveal: before.winnerReveal }), back)
    }
  }
})

test('Back cancels current entry docking and invalidates its completion', () => {
  for (const { state, id } of pendingRoundCases()) {
    const docking = dispatch(onSlide(state, id), 'NEXT')
    assert.ok(docking.winnerEntryPending)
    const back = dispatch(docking, 'BACK')
    assert.equal(currentSlide(back).id, id)
    assert.equal(back.beat, 2)
    assertEntryCancelled(back)
    assert.equal(dispatch(back, 'COMPLETE_WINNER_ENTRY', { expectedTransition: docking.winnerEntryPending }), back)
  }
})

test('Back from a pending entrance restores the preceding enabled slide and Next returns to the same round', () => {
  for (const { state, id, previous } of pendingRoundCases()) {
    const back = dispatch(onSlide(state, id), 'BACK')
    assert.equal(currentSlide(back).id, previous)
    assert.equal(back.beat, currentSlide(back).lastBeat)
    assertEntryCancelled(back)
    const returned = dispatch(back, 'NEXT')
    assert.equal(currentSlide(returned).id, id)
    assert.equal(returned.beat, 2)
    assertEntryCancelled(returned)
  }
})

test('Back from legacy early entry first restores the same pending entrance', () => {
  for (const { state, id, number, previous } of pendingRoundCases()) {
    const back = dispatch(openEntry(state, id, number, 0), 'BACK')
    assert.equal(currentSlide(back).id, id)
    assert.equal(back.beat, 2)
    assertEntryCancelled(back)
    assert.equal(currentSlide(dispatch(back, 'BACK')).id, previous)
  }
})

test('holding blocks Back during entry and slot settling until resumed', () => {
  for (const { state, id, number } of pendingRoundCases()) {
    const entry = openEntry(state, id, number)
    for (const before of [entry, dispatch(entry, 'START_WINNER_REVEAL')]) {
      const held = dispatch(before, 'TOGGLE_HOLDING')
      assert.equal(dispatch(held, 'BACK'), held)
      assertEntryCancelled(dispatch(dispatch(held, 'RESUME'), 'BACK'))
    }
  }
})

test('Back from editing an uncommitted original preserves its selection and skips its decision until revisited', () => {
  const recorded = announceEntry(openEntry(createDrawState(), 'amazon', '42'))
  const editing = openEntry(recorded, 'amazon', '43')
  const back = dispatch(editing, 'BACK')
  assertEntryCancelled(back)
  assert.equal(currentSlide(back).id, 'lets-begin')
  assert.equal(back.winners.amazon, '42')
  const returned = dispatch(back, 'NEXT')
  assert.equal(currentSlide(returned).id, 'amazon')
  assert.equal(returned.beat, 3)
  assert.equal(getDrawView(returned).winnerStatus, 'pending')
})

test('fresh photo delay runs once; originals revisit as candidates and awarded prizes revisit as celebrations', () => {
  for (const { state, id, number } of pendingRoundCases()) {
    const announced = announceEntry(openEntry(state, id, number))
    assert.deepEqual(announced.freshWinnerReveal, { slideId: id, number })
    assert.equal(getDrawView(announced).winnerSpotlight, id === 'amazon')
    assert.equal(getDrawView(announced).winnerCelebration, id !== 'amazon')
    const back = dispatch(announced, 'BACK')
    assert.equal(back.freshWinnerReveal, null)
    const returned = dispatch(back, 'NEXT')
    assert.equal(currentSlide(returned).id, id)
    assert.equal(returned.beat, 3)
    assert.equal(returned.freshWinnerReveal, null)
    assert.equal(winnerFor(currentSlide(returned), returned), number)
  }
})

test('leaving a fresh selection clears its marker on decision navigation or award continuation', () => {
  for (const { state, id, number } of pendingRoundCases()) {
    const announced = announceEntry(openEntry(state, id, number))
    let next = dispatch(announced, 'NEXT')
    assert.equal(next.freshWinnerReveal, null)
    if (id === 'amazon') {
      assert.equal(currentSlide(next).id, 'decision-amazon')
      assert.equal(next.winnerDockPending, null)
    } else if (id === 'finale-grand') {
      assert.equal(currentSlide(next).id, 'finale-results')
      assert.equal(next.winnerDockPending, null)
    } else {
      assert.equal(currentSlide(next).id, 'outcome-rm-williams')
      assert.equal(next.winnerDockPending, null)
    }
    const revisited = dispatch(next, 'BACK')
    assert.equal(currentSlide(revisited).id, id)
    assert.equal(revisited.freshWinnerReveal, null)
    assert.equal(winnerFor(currentSlide(revisited), revisited), number)
    for (const type of ['HOME', 'END', 'RESET', 'OPEN_WINNER', 'CLEAR_WINNER', 'CLOSE_WINNER']) {
      assert.equal(dispatch(announced, type).freshWinnerReveal, null)
    }
  }
})

test('reload clears animation tokens and editing a pending candidate gets a new fresh marker', () => {
  const announced = announceEntry(openEntry(createDrawState(), 'amazon', '42'))
  const restored = createDrawState(JSON.parse(JSON.stringify(announced)))
  assert.equal(restored.freshWinnerReveal, null)
  assert.equal(restored.winners.amazon, '42')
  const updated = announceEntry(openEntry(announced, 'amazon', '43'))
  assert.deepEqual(updated.freshWinnerReveal, { slideId: 'amazon', number: '43' })
  assert.notEqual(updated.freshWinnerReveal, announced.freshWinnerReveal)
})
