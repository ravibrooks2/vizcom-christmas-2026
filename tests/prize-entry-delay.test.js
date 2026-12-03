import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { canBeginWinnerEntry, createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'
import { immediateRedraw, lockedDraw as completedLockedDraw } from './helpers/flowFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const currentSlide = (state) => slides[state.slideIndex]
const onSlide = (state, id, beat = 2) => ({ ...state, slideIndex: slides.findIndex(slide => slide.id === id), beat })
const legacyTimerAction = (state) => ({ type: 'AUTO_OPEN_WINNER', slideId: currentSlide(state).id, beat: state.beat, expectedState: state })
const completeAction = (state) => ({ type: 'COMPLETE_WINNER_ENTRY', expectedTransition: state.winnerEntryPending })

function lockedDraw() {
  return completedLockedDraw()
}

test('a pending prize starts its bundled title and artwork entrance, then Next starts docking before entry', () => {
  let state = onSlide(createDrawState(), 'amazon', 0)
  assert.equal(state.winnerEntryPending, null)
  assert.equal(canBeginWinnerEntry(state), false)
  state = dispatch(state, 'NEXT')
  assert.equal(state.beat, 2)
  assert.equal(state.dialog, null)
  assert.equal(state.winnerEntryPending, null)
  assert.equal(canBeginWinnerEntry(state), true)
  const docking = dispatch(state, 'NEXT')
  assert.deepEqual(docking.winnerEntryPending, { slideId: 'amazon', beat: 2 })
  assert.equal(docking.dialog, null, 'Entry waits for docking and the short gap to finish')
  assert.equal(docking.beat, 2)
  assert.equal(docking.slideIndex, state.slideIndex)
  assert.equal(docking.winners, state.winners)
  assert.equal(docking.finale, state.finale)
  assert.equal(canBeginWinnerEntry(docking), false)
  assert.equal(dispatch(docking, 'NEXT'), docking, 'Repeated Next cannot skip or restart docking')
})

test('every original prize enters at its combined title and artwork step with no number-entry action', () => {
  for (const target of prizes) {
    const winners = Object.fromEntries(prizes.flatMap((prize, index) => prize.id === target.id ? [] : [[prize.id, String(index + 1).padStart(2, '0')]]))
    const targetIndex = slides.findIndex((slide) => slide.id === target.id)
    let previousIndex = targetIndex - 1
    while (slides[previousIndex].redrawOf) previousIndex -= 1
    const previous = slides[previousIndex]
    const before = onSlide(createDrawState(confirmedSavedDraw(winners)), previous.id, previous.lastBeat)
    const entrance = dispatch(before, 'NEXT')
    assert.equal(currentSlide(entrance).id, target.id)
    assert.equal(entrance.beat, 2)
    assert.equal(entrance.dialog, null)
    assert.equal(entrance.winnerEntryPending, null)
    assert.equal(entrance.winners, before.winners)
    assert.equal(entrance.finale, before.finale)
    assert.equal(canBeginWinnerEntry(entrance), true)
  }
})

test('redraw and grand prizes share the bundled entrance, with redraw celebration continuing directly', () => {
  const redraw = dispatch(onSlide(immediateRedraw(), 'outcome-amazon', 0), 'NEXT')
  assert.equal(currentSlide(redraw).id, 'redraw-amazon')
  assert.equal(redraw.beat, 2)
  assert.equal(redraw.dialog, null)
  assert.equal(redraw.winnerEntryPending, null)
  const entering = dispatch(redraw, 'NEXT')
  const opened = drawReducer(entering, completeAction(entering))
  const announced = dispatch(dispatch(opened, 'CHANGE_INPUT', { value: '11' }), 'ANNOUNCE_WINNER')
  const nextRound = dispatch(announced, 'NEXT')
  assert.equal(currentSlide(nextRound).id, 'outcome-rm-williams')
  assert.equal(nextRound.winnerDockPending, null)
  const reveal = onSlide(dispatch(nextRound, 'LOCK_CHOICES'), 'finale-offer', 0)
  const grand = dispatch(dispatch(reveal, 'NEXT'), 'NEXT')
  assert.equal(currentSlide(grand).id, 'finale-grand')
  assert.equal(grand.beat, 2)
  assert.equal(grand.dialog, null)
  assert.equal(grand.winnerEntryPending, null)
  assert.equal(canBeginWinnerEntry(grand), true)
})

test('legacy early prize beats normalize to the bundled entrance before manual Next may dock', () => {
  for (const beat of [0, 1]) {
    const entrance = dispatch(onSlide(createDrawState(), 'amazon', beat), 'NEXT')
    assert.equal(entrance.beat, 2)
    assert.equal(entrance.dialog, null)
    assert.equal(entrance.winnerEntryPending, null)
    assert.ok(dispatch(entrance, 'NEXT').winnerEntryPending)
  }
})

test('only a manual docking transition and its current completion can open number entry', () => {
  const state = onSlide(createDrawState(), 'amazon')
  const action = legacyTimerAction(state)
  assert.equal(drawReducer(state, action), state, 'The removed automatic action cannot start docking')
  const docking = dispatch(state, 'NEXT')
  assert.equal(docking.dialog, null)
  assert.equal(docking.input, '')
  assert.equal(docking.winnerReveal, null)
  assert.ok(docking.winnerEntryPending)
  assert.equal(docking.winners, state.winners)
  assert.equal(docking.finale, state.finale)
  assert.equal(drawReducer(docking, action), docking)
  assert.equal(drawReducer(docking, { type: 'COMPLETE_WINNER_ENTRY' }), docking)
  assert.equal(drawReducer(docking, { type: 'COMPLETE_WINNER_ENTRY', expectedTransition: { ...docking.winnerEntryPending } }), docking)
  const completion = completeAction(docking)
  const opened = drawReducer(docking, completion)
  assert.equal(opened.dialog, 'amazon')
  assert.equal(opened.winnerEntryPending, null)
  assert.equal(opened.input, '')
  assert.equal(opened.winners, state.winners)
  assert.equal(opened.finale, state.finale)
  assert.equal(drawReducer(opened, completion), opened)
  assert.equal(dispatch(opened, 'NEXT'), opened)
})

test('manual Next docks pending original, enabled returned, and grand prizes only', () => {
  const initial = createDrawState()
  const locked = lockedDraw()
  for (const state of [onSlide(initial, 'amazon'), onSlide(immediateRedraw(), 'redraw-amazon'), onSlide(locked, 'finale-grand')]) {
    assert.equal(canBeginWinnerEntry(state), true, currentSlide(state).id)
    assert.equal(drawReducer(state, legacyTimerAction(state)), state)
    const docking = dispatch(state, 'NEXT')
    assert.equal(docking.dialog, null)
    assert.equal(docking.winnerEntryPending.slideId, currentSlide(state).id)
    assert.equal(drawReducer(docking, completeAction(docking)).dialog, currentSlide(state).id)
  }
  const blocked = [
    onSlide(initial, 'title'), onSlide(initial, 'finale-offer'),
    onSlide(initial, 'amazon', 0), onSlide(initial, 'amazon', 1),
    onSlide(initial, 'redraw-amazon'), onSlide(initial, 'finale-grand'),
    onSlide(locked, 'redraw-rm-williams'), onSlide(locked, 'amazon'),
    onSlide(createDrawState({ winners: { amazon: '42' } }), 'amazon'),
    { ...onSlide(initial, 'amazon'), finale: { ...initial.finale, locked: true } },
    { ...onSlide(initial, 'amazon'), holdingMode: 'placeholders' },
    { ...onSlide(initial, 'amazon'), dialog: 'amazon' },
  ]
  for (const state of blocked) {
    assert.equal(canBeginWinnerEntry(state), false, `${currentSlide(state).id} at beat ${state.beat}`)
    assert.equal(drawReducer(state, legacyTimerAction(state)), state)
  }
})

test('legacy automatic entry actions are inert before and after manual transitions, holding, or reset', () => {
  const state = onSlide(createDrawState(), 'amazon')
  const stale = legacyTimerAction(state)
  const docking = dispatch(state, 'NEXT')
  const held = dispatch(state, 'TOGGLE_HOLDING')
  const states = [state, docking, dispatch(docking, 'CLOSE_WINNER'), dispatch(dispatch(state, 'BACK'), 'NEXT'),
    held, dispatch(held, 'RESUME'), dispatch(state, 'HOME'), onSlide(dispatch(state, 'RESET'), 'amazon')]
  for (const changed of states) assert.equal(drawReducer(changed, stale), changed)
  for (const action of [{ ...stale, expectedState: undefined }, { ...stale, slideId: 'rm-williams' }, { ...stale, beat: 1 }]) {
    assert.equal(drawReducer(state, action), state)
  }
  const returned = dispatch(held, 'RESUME')
  assert.equal(canBeginWinnerEntry(returned), true)
  assert.equal(drawReducer(returned, legacyTimerAction(returned)), returned)
  assert.ok(dispatch(returned, 'NEXT').winnerEntryPending)
})

test('canceling or leaving docking invalidates completion even after returning to the same prize and beat', () => {
  const docking = dispatch(onSlide(createDrawState(), 'amazon'), 'NEXT')
  const stale = completeAction(docking)
  const canceled = [dispatch(docking, 'CLOSE_WINNER'), dispatch(docking, 'CLEAR_WINNER'),
    dispatch(docking, 'CHANGE_INPUT', { value: '42' }), dispatch(docking, 'BACK'),
    dispatch(docking, 'HOME'), dispatch(docking, 'END'), dispatch(docking, 'RESET')]
  for (const state of canceled) {
    assert.equal(state.winnerEntryPending, null)
    assert.equal(drawReducer(state, stale), state)
    assert.equal(state.dialog, null)
  }
  const returned = dispatch(dispatch(docking, 'BACK'), 'NEXT')
  const restarted = dispatch(returned, 'NEXT')
  assert.deepEqual(restarted.winnerEntryPending, docking.winnerEntryPending)
  assert.notEqual(restarted.winnerEntryPending, docking.winnerEntryPending)
  assert.equal(drawReducer(restarted, stale), restarted)
  assert.equal(drawReducer(restarted, completeAction(restarted)).dialog, 'amazon')
})

test('holding keeps docking available to resume and prevents completion while held', () => {
  const docking = dispatch(onSlide(createDrawState(), 'amazon'), 'NEXT')
  const held = dispatch(docking, 'TOGGLE_HOLDING')
  assert.equal(held.winnerEntryPending, docking.winnerEntryPending)
  assert.equal(drawReducer(held, completeAction(docking)), held)
  assert.equal(dispatch(held, 'NEXT'), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(resumed.winnerEntryPending, docking.winnerEntryPending)
  assert.equal(drawReducer(resumed, completeAction(docking)).dialog, 'amazon')
})

test('completion rejects a mismatched prize, beat, or newly ineligible round', () => {
  const docking = dispatch(onSlide(createDrawState(), 'amazon'), 'NEXT')
  const completion = completeAction(docking)
  for (const state of [onSlide(docking, 'rm-williams'), { ...docking, beat: 1 },
    { ...docking, dialog: 'amazon' }, { ...docking, winners: { amazon: '42' } },
    { ...docking, finale: { ...docking.finale, locked: true } }]) assert.equal(drawReducer(state, completion), state)
})

test('Back restores the artwork and W docks at artwork beat while opening earlier beats directly', () => {
  const back = dispatch(onSlide(createDrawState(), 'rm-williams', 0), 'BACK')
  assert.equal(currentSlide(back).id, 'amazon')
  assert.equal(back.beat, 2)
  assert.equal(back.dialog, null)
  assert.equal(back.winnerEntryPending, null)
  assert.equal(canBeginWinnerEntry(back), true)
  for (const beat of [0, 1]) {
    const opened = dispatch(onSlide(createDrawState(), 'amazon', beat), 'OPEN_WINNER')
    assert.equal(opened.dialog, 'amazon')
    assert.equal(opened.winnerEntryPending, null)
  }
  const docking = dispatch(back, 'OPEN_WINNER')
  assert.equal(docking.dialog, null)
  assert.ok(docking.winnerEntryPending)
  assert.equal(dispatch(docking, 'OPEN_WINNER'), docking)
})

test('a pending original returns to its neutral spotlight and can be corrected before deciding', () => {
  const state = onSlide(createDrawState({ winners: { amazon: '42' } }), 'amazon')
  assert.equal(canBeginWinnerEntry(state), false)
  assert.equal(drawReducer(state, legacyTimerAction(state)), state)
  const revealed = dispatch(state, 'NEXT')
  assert.equal(revealed.beat, 3)
  assert.equal(revealed.winnerDockPending, null)
  assert.equal(revealed.dialog, null)
  assert.equal(revealed.winners.amazon, '42')
  const editing = dispatch(state, 'OPEN_WINNER')
  assert.equal(editing.dialog, 'amazon')
  assert.equal(editing.input, '42')
  assert.equal(editing.winnerEntryPending, null)
})
