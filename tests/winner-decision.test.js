import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer, getDrawView, slideEnabled } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const currentSlide = (state) => slides[state.slideIndex]
const onSlide = (state, id, beat = 0) => ({ ...state, slideIndex: slides.findIndex((slide) => slide.id === id), beat })
const originalWinners = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
const decision = (state) => getDrawView(state).decision
const tick = (state, elapsedMs, expectedTimer = state.decisionRounds.amazon?.token) => dispatch(state, 'TICK_DECISION_TIMER', { elapsedMs, expectedTimer })
function decisionState(number = '21', saved = {}) {
  const state = dispatch(onSlide(createDrawState({ ...saved, winners: { ...saved.winners, amazon: number } }), 'amazon', 3), 'NEXT')
  assert.equal(currentSlide(state).id, 'decision-amazon')
  return state
}
const commit = (state, choice) => dispatch(state, 'COMMIT_DECISION', { choice })

test('opening visits all four AI artworks between the celebration and Rocky before welcome and game rules', () => {
  assert.deepEqual(slides.slice(0, 12).map(({ id }) => id), [
    'christmas-celebration', 'first-ai-dj', 'first-ai-john', 'first-ai-kim', 'first-ai-matt',
    'rocky-video', 'title', 'fast-seven-title', 'prize-gallery', 'mystery-grand-prize', 'lets-begin', 'amazon',
  ])
  for (const { id } of prizes) {
    const index = slides.findIndex((slide) => slide.id === id)
    assert.deepEqual(slides.slice(index + 1, index + 4).map((slide) => slide.id), [`decision-${id}`, `outcome-${id}`, `redraw-${id}`])
  }
  assert.equal(slides.filter(({ redrawOf }) => redrawOf).length, prizes.length)
  assert.equal(slideEnabled(slides.find(({ id }) => id === 'decision-amazon'), createDrawState()), false)
})

test('opening navigates forward and back without altering saved winners and decisions', () => {
  let state = createDrawState(confirmedSavedDraw({ 'delonghi-coffee': '21' }))
  const saved = JSON.stringify({ winners: state.winners, finale: state.finale })
  for (const id of ['first-ai-dj', 'first-ai-john', 'first-ai-kim', 'first-ai-matt', 'rocky-video', 'title', 'fast-seven-title', 'prize-gallery', 'mystery-grand-prize', 'lets-begin', 'amazon']) {
    while (currentSlide(state).type === 'gallery' && state.beat < currentSlide(state).lastBeat) state = dispatch(state, 'NEXT')
    if (currentSlide(state).type === 'offer' && state.beat === 0) state = dispatch(state, 'NEXT')
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, id)
    assert.equal(state.dialog, null)
  }
  for (const id of ['lets-begin', 'mystery-grand-prize', 'prize-gallery', 'fast-seven-title', 'title', 'rocky-video', 'first-ai-matt', 'first-ai-kim', 'first-ai-john', 'first-ai-dj', 'christmas-celebration']) {
    while (currentSlide(state).type === 'gallery' && state.beat > 0) state = dispatch(state, 'BACK')
    if (currentSlide(state).type === 'offer' && state.beat > 0) state = dispatch(state, 'BACK')
    state = dispatch(state, 'BACK')
    assert.equal(currentSlide(state).id, id)
  }
  assert.equal(JSON.stringify({ winners: state.winners, finale: state.finale }), saved)
})

test('a neutral original candidate advances directly to a visible running 30-second decision', () => {
  const original = onSlide(createDrawState({ winners: { amazon: '21' } }), 'amazon', 3)
  assert.equal(getDrawView(original).winnerStatus, 'pending')
  const state = dispatch(original, 'NEXT')
  assert.equal(state.winnerDockPending, null, 'Do not show a WINNER frame before deciding')
  assert.equal(decision(state).number, '21')
  assert.equal(decision(state).remainingMs, 30000)
  assert.equal(decision(state).running, true)
  assert.equal(decision(state).optionsVisible, true)
  assert.equal(decision(state).choice, null)
  assert.equal(decision(state).confirmed, false)
  assert.equal(dispatch(state, 'NEXT').slideIndex, state.slideIndex)
  assert.deepEqual(state.finale.selections, {})
})

test('TAKE commits immediately to a congratulations outcome and skips redraw', () => {
  const state = commit(decisionState(), 'keep')
  assert.equal(currentSlide(state).id, 'outcome-amazon')
  assert.equal(decision(state).confirmed, true)
  assert.equal(decision(state).running, false)
  assert.equal(decision(state).choice, 'keep')
  assert.deepEqual(state.finale.selections, {})
  assert.deepEqual(state.finale.decisions.amazon, { number: '21', choice: 'keep' })
  assert.equal(getDrawView(onSlide(state, 'amazon', 4)).winnerStatus, 'keep')
  assert.equal(currentSlide(dispatch(state, 'NEXT')).id, 'rm-williams')
})

test('RISK commits immediately to a Grand Prize entrant outcome then the same prize redraw', () => {
  const state = commit(decisionState(), 'enter')
  assert.equal(currentSlide(state).id, 'outcome-amazon')
  assert.deepEqual(state.finale.selections, { amazon: '21' })
  assert.equal(decision(state).choice, 'enter')
  assert.equal(getDrawView(onSlide(state, 'amazon', 4)).winnerStatus, 'enter')
  const redraw = dispatch(state, 'NEXT')
  assert.equal(currentSlide(redraw).id, 'redraw-amazon')
  assert.equal(redraw.beat, 2)
  assert.equal(redraw.finale.locked, false)
  assert.equal(redraw.dialog, null)
  const entry = dispatch(redraw, 'NEXT')
  assert.ok(entry.winnerEntryPending)
})

test('TIME’S UP automatically forfeits both opportunities and returns straight to lucky draw', () => {
  let state = tick(decisionState(), 7250)
  assert.equal(decision(state).remainingMs, 22750)
  const token = state.decisionRounds.amazon.token
  state = tick(state, 22750)
  assert.equal(currentSlide(state).id, 'redraw-amazon')
  assert.equal(state.dialog, null)
  assert.equal(state.beat, 2)
  assert.deepEqual(state.finale.decisions.amazon, { number: '21', choice: 'forfeit' })
  assert.deepEqual(state.finale.selections, {})
  assert.deepEqual(getDrawView(state).entries, [])
  assert.equal(state.decisionRounds.amazon.remainingMs, 0)
  assert.equal(state.decisionRounds.amazon.running, false)
  assert.equal(getDrawView(onSlide(state, 'amazon', 4)).winnerStatus, 'forfeit')
  assert.equal(tick(state, 500, token), state)
  assert.equal(commit(onSlide(state, 'decision-amazon'), 'enter').finale, state.finale,
    'No late choice can undo a forfeit')
})

test('provisional legacy selection does not bypass automatic forfeiture', () => {
  let state = dispatch(decisionState(), 'SELECT_DECISION', { choice: 'enter' })
  assert.equal(decision(state).choice, 'enter')
  assert.deepEqual(state.finale.selections, {})
  state = tick(state, 30001)
  assert.equal(state.finale.decisions.amazon.choice, 'forfeit')
  assert.deepEqual(state.finale.selections, {})
})

test('timer accepts only its live identity, positive finite elapsed time and matching contestant', () => {
  const state = decisionState()
  for (const elapsedMs of [0, -1, NaN, Infinity, '100']) assert.equal(tick(state, elapsedMs), state)
  assert.equal(dispatch(state, 'TICK_DECISION_TIMER', { elapsedMs: 250 }), state)
  assert.equal(tick(state, 250, { ...state.decisionRounds.amazon.token }), state)
  const changed = { ...state, winners: { amazon: '42' } }
  assert.equal(tick(changed, 250), changed)
  assert.equal(decision(tick(state, 250)).remainingMs, 29750)
})

test('holding freezes the clock and blocks choices until resumed', () => {
  const state = tick(decisionState(), 4500)
  const token = state.decisionRounds.amazon.token
  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(tick(held, 9000, token), held)
  assert.equal(commit(held, 'enter'), held)
  assert.equal(decision(held).remainingMs, 25500)
  assert.equal(decision(tick(dispatch(held, 'RESUME'), 500, token)).remainingMs, 25000)
})

test('Back to the original winner continues the same decision countdown', () => {
  const state = tick(decisionState(), 7000)
  const token = state.decisionRounds.amazon.token
  const previous = dispatch(state, 'BACK')
  assert.equal(currentSlide(previous).id, 'amazon')
  assert.equal(previous.beat, 3)
  assert.equal(getDrawView(previous).winnerStatus, 'pending')
  assert.equal(previous.decisionRounds.amazon.running, true)
  const returned = dispatch(tick(previous, 5000, token), 'NEXT')
  assert.equal(decision(returned).remainingMs, 18000)
  assert.equal(decision(returned).running, true)
  assert.equal(returned.decisionRounds.amazon.token, token)
  assert.equal(decision(tick(returned, 500)).remainingMs, 17500)
})

test('confirmed decisions persist and remain readonly across reload, Back and old edit actions', () => {
  for (const choice of ['keep', 'enter']) {
    const confirmed = commit(decisionState(), choice)
    const restored = createDrawState(JSON.parse(JSON.stringify(confirmed)))
    const reviewed = dispatch(onSlide(restored, 'amazon', 4), 'NEXT')
    assert.equal(currentSlide(reviewed).id, 'outcome-amazon')
    assert.equal(decision(reviewed).confirmed, true)
    assert.equal(decision(reviewed).choice, choice)
    assert.equal(decision(reviewed).running, false)
    for (const type of ['EDIT_DECISION', 'START_DECISION_TIMER', 'SELECT_DECISION', 'COMMIT_DECISION', 'CONFIRM_DECISION']) {
      const unchanged = dispatch(reviewed, type, { choice: choice === 'keep' ? 'enter' : 'keep' })
      assert.equal(unchanged, reviewed)
    }
    const back = dispatch(reviewed, 'BACK')
    assert.equal(currentSlide(back).id, 'lets-begin')
    assert.equal(back.beat, 0)
    assert.equal(slideEnabled(slides.find(({ id }) => id === 'decision-amazon'), back), false)
    assert.equal(slideEnabled(slides.find(({ id }) => id === 'amazon'), back), false)
    const refused = dispatch(back, 'OPEN_WINNER')
    assert.equal(refused.dialog, null)
    assert.deepEqual(refused.winners, confirmed.winners)
  }
})

test('changing an uncommitted original resets only its own provisional clock', () => {
  let state = tick(decisionState('21', confirmedSavedDraw({ 'rm-williams': '02' })), 9000)
  state = dispatch(state, 'BACK')
  state = dispatch(state, 'OPEN_WINNER')
  state = dispatch(state, 'CHANGE_INPUT', { value: '42' })
  state = dispatch(state, 'ANNOUNCE_WINNER')
  assert.equal(state.winners.amazon, '42')
  assert.deepEqual(state.finale.decisions['rm-williams'], { number: '02', choice: 'keep' })
  state = dispatch(state, 'NEXT')
  assert.equal(decision(state).number, '42')
  assert.equal(decision(state).remainingMs, 30000)
  assert.equal(decision(state).choice, null)
})

test('reload drops only provisional clock state and never grants unconfirmed Grand Prize entry', () => {
  const running = dispatch(tick(decisionState(), 9000), 'SELECT_DECISION', { choice: 'enter' })
  const restored = createDrawState(JSON.parse(JSON.stringify(running)))
  assert.deepEqual(restored.decisionRounds, {})
  const reviewed = dispatch(onSlide(restored, 'amazon', 3), 'NEXT')
  assert.equal(decision(reviewed).remainingMs, 30000)
  assert.equal(decision(reviewed).running, true)
  assert.equal(decision(reviewed).choice, null)
  assert.deepEqual(reviewed.finale.selections, {})
})

test('summary locking requires every decision and immediate redraw to be complete', () => {
  const unreviewed = dispatch(createDrawState({ winners: originalWinners }), 'END')
  assert.equal(dispatch(unreviewed, 'LOCK_CHOICES').finale.locked, false)
  const pendingRedraw = dispatch(createDrawState(confirmedSavedDraw(originalWinners, { amazon: '01' })), 'END')
  assert.equal(dispatch(pendingRedraw, 'LOCK_CHOICES').finale.locked, false)
  const reviewed = dispatch(createDrawState(confirmedSavedDraw(originalWinners, { amazon: '01' }, { replacements: { amazon: '12' } })), 'END')
  const locked = dispatch(reviewed, 'LOCK_CHOICES')
  assert.equal(locked.finale.locked, true)
  assert.equal(dispatch(locked, 'UNLOCK_CHOICES'), locked)
  for (const slide of slides.filter(({ type }) => type === 'decision')) assert.equal(slideEnabled(slide, locked), false)
})

test('stale saved decisions do not grant Grand Prize eligibility to changed contestants', () => {
  const state = createDrawState({ winners: originalWinners, finale: { version: 1, locked: false,
    selections: { amazon: '21' }, decisions: { amazon: { number: '21', choice: 'enter' },
      'rm-williams': { number: '02', choice: 'enter' }, 'mandoon-estate': { number: '03', choice: 'keep' },
      'coles-myer': { number: '04', choice: 'invented' }, 'john-philp-1': { number: '08', choice: 'enter' } } } })
  assert.deepEqual(state.finale.selections, {})
  assert.deepEqual(state.finale.decisions, { 'mandoon-estate': { number: '03', choice: 'keep' } })
  assert.deepEqual(getDrawView(state).entries, [])
})

test('legacy locked draws infer final decisions without discarding original history', () => {
  const legacy = { version: 1, selections: { amazon: '01' }, locked: true,
    originalWinners, replacements: { amazon: '12' }, grandWinner: '01' }
  const state = createDrawState({ winners: { amazon: '65' }, finale: legacy })
  assert.deepEqual(state.winners, originalWinners)
  assert.deepEqual(state.finale.decisions.amazon, { number: '01', choice: 'enter' })
  for (const { id } of prizes.slice(1)) assert.equal(state.finale.decisions[id].choice, 'keep')
  assert.equal(state.finale.grandWinner, '01')
})
