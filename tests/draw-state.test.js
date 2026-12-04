import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { contestantNumber, createDrawState, drawReducer, getDrawView, validateWinner } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const currentSlide = (state) => slides[state.slideIndex]
const onSlide = (state, id, beat = 0) => ({ ...state, slideIndex: slides.findIndex((slide) => slide.id === id), beat })
const originals = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
function announce(state, value) {
  assert.ok(state.dialog)
  const entered = dispatch(state, 'CHANGE_INPUT', { value })
  assert.equal(getDrawView(entered).validation.ok, true, `${value} should be eligible on ${state.dialog}`)
  return dispatch(entered, 'ANNOUNCE_WINNER')
}
function advanceTo(state, predicate) {
  for (let step = 0; step < 200; step += 1) {
    if (predicate(state)) return state
    assert.equal(state.dialog, null, 'Do not skip pending number entry')
    const next = state.holdingMode ? dispatch(state, 'RESUME')
      : state.winnerEntryPending ? dispatch(state, 'COMPLETE_WINNER_ENTRY', { expectedTransition: state.winnerEntryPending })
      : state.winnerDockPending ? dispatch(state, 'COMPLETE_WINNER_DOCK', { expectedTransition: state.winnerDockPending }) : dispatch(state, 'NEXT')
    assert.notEqual(next, state, `Stopped on ${currentSlide(state).id}`)
    state = next
  }
  assert.fail('Requested position was not reached')
}
function resolveRounds(choices = {}, saved = {}) {
  let state = createDrawState(saved)
  const visited = []
  let breakState = null
  for (let step = 0; step < 200; step += 1) {
    visited.push(currentSlide(state).id)
    if (currentSlide(state).id === 'intermission' && !breakState) breakState = state
    if (currentSlide(state).type === 'choices') return { state, visited, breakState }
    if (state.winnerEntryPending) state = dispatch(state, 'COMPLETE_WINNER_ENTRY', { expectedTransition: state.winnerEntryPending })
    else if (state.winnerDockPending) state = dispatch(state, 'COMPLETE_WINNER_DOCK', { expectedTransition: state.winnerDockPending })
    else if (state.dialog) {
      const slide = currentSlide(state)
      state = announce(state, slide.redrawOf ? String(12 + prizes.findIndex(({ id }) => id === slide.redrawOf)) : originals[slide.id])
    } else if (currentSlide(state).type === 'decision') {
      const choice = choices[currentSlide(state).prizeId] ?? 'keep'
      state = choice === 'forfeit' ? dispatch(state, 'TICK_DECISION_TIMER', {
        expectedTimer: state.decisionRounds[currentSlide(state).prizeId].token, elapsedMs: 30000,
      }) : dispatch(state, 'COMMIT_DECISION', { choice })
    } else state = dispatch(state, 'NEXT')
  }
  assert.fail('Seven rounds did not complete')
}

test('all seven rounds and required redraws finish before the break, then the Grand Prize finale follows', () => {
  const rounds = resolveRounds({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  let state = rounds.state
  assert.deepEqual(state.winners, originals)
  assert.deepEqual(state.finale.replacements, { amazon: '12', 'delonghi-coffee': '18' })
  assert.deepEqual(getDrawView(state).entries.map(({ number }) => number), ['01'])
  assert.ok(rounds.visited.indexOf('redraw-amazon') < rounds.visited.indexOf('rm-williams'))
  assert.equal(rounds.visited.includes('outcome-delonghi-coffee'), false, 'Timeout goes directly to redraw')
  const breakIndex = rounds.visited.indexOf('intermission')
  assert.ok(breakIndex > rounds.visited.indexOf('redraw-delonghi-coffee'))
  for (const { id } of prizes) {
    for (const roundId of [id, `decision-${id}`]) {
      assert.ok(rounds.visited.indexOf(roundId) >= 0 && rounds.visited.indexOf(roundId) < breakIndex,
        `${roundId} completes before the break`)
    }
  }
  assert.deepEqual(rounds.breakState.winners, originals)
  assert.deepEqual(rounds.breakState.finale.decisions, state.finale.decisions)
  assert.deepEqual(rounds.breakState.finale.replacements, state.finale.replacements)
  assert.equal(rounds.breakState.finale.grandWinner, null)
  assert.equal(rounds.breakState.finale.locked, false)
  const completedBreak = advanceTo(rounds.breakState, (draw) => currentSlide(draw).id === 'intermission' && draw.beat === 2)
  assert.equal(currentSlide(dispatch(completedBreak, 'NEXT')).id, 'special-thanks')
  assert.equal(currentSlide(dispatch(state, 'BACK')).id, 'ai-competition-winner')
  assert.deepEqual(rounds.visited.slice(breakIndex).filter((id, index, ids) => index === 0 || id !== ids[index - 1]),
    ['intermission', 'special-thanks', 'russell-video', 'john-prize-winners', 'ai-competition-winner', 'finale-choices'])
  const previousAward = dispatch(dispatch(dispatch(completedBreak, 'BACK'), 'BACK'), 'BACK')
  assert.equal(currentSlide(previousAward).id, 'redraw-delonghi-coffee')
  assert.equal(getDrawView(previousAward).winnerCelebration, true)
  assert.equal(currentSlide(dispatch(previousAward, 'NEXT')).id, 'intermission')
  assert.equal(rounds.visited.includes('finale-grand'), false, 'The Grand Prize draw remains after the break')
  assert.ok(slides.findIndex(({ id }) => id === 'finale-grand') > slides.findIndex(({ id }) => id === 'intermission'))
  assert.equal(getDrawView(state).isComplete, false)
  state = dispatch(state, 'LOCK_CHOICES')
  assert.equal(state.finale.locked, true)
  state = advanceTo(state, (draw) => draw.dialog === 'finale-grand')
  assert.equal(validateWinner(currentSlide(state), '18', state).ok, false)
  assert.equal(validateWinner(currentSlide(state), '07', state).ok, false)
  state = announce(state, '01')
  state = advanceTo(state, (draw) => currentSlide(draw).type === 'results')
  assert.equal(getDrawView(state).isComplete, true)
  assert.equal(state.finale.grandWinner, '01')
  state = dispatch(state, 'NEXT', { hasPhotos: true })
  assert.equal(state.holdingMode, 'photos')
  assert.equal(dispatch(state, 'NEXT'), state)
})

test('TAKE outcomes skip their redraws and everyone keeping skips the Grand Prize draw', () => {
  const { state: reviewed, visited } = resolveRounds()
  assert.equal(visited.some((id) => id.startsWith('redraw-')), false)
  assert.equal(visited.filter((id) => id.startsWith('outcome-')).length, prizes.length)
  const locked = dispatch(reviewed, 'LOCK_CHOICES')
  const result = advanceTo(locked, (state) => currentSlide(state).type === 'results')
  assert.deepEqual(getDrawView(result).entries, [])
  assert.equal(getDrawView(result).isComplete, true)
  const noPhotos = dispatch(result, 'NEXT', { hasPhotos: false })
  assert.equal(noPhotos.holdingMode, null)
  assert.equal(noPhotos.message, 'No photos added yet.')
  const photos = dispatch(result, 'NEXT', { hasPhotos: true })
  assert.equal(photos.holdingMode, 'photos', 'A completed no-entry draw can still begin the event photos')
  assert.equal(currentSlide(photos).id, 'finale-results')
  assert.equal(photos.winners, result.winners)
  assert.equal(photos.finale, result.finale)
  const resumed = dispatch(photos, 'RESUME')
  assert.equal(currentSlide(resumed).id, 'finale-results')
  assert.equal(resumed.holdingMode, null)
  assert.equal(resumed.winners, result.winners)
  assert.equal(resumed.finale, result.finale)
})

test('results keep the photo slideshow gated while an original, decision, replacement or Grand Prize award is missing', () => {
  const missingOriginals = { ...originals }
  delete missingOriginals['delonghi-coffee']
  const unfinished = [
    createDrawState(confirmedSavedDraw(missingOriginals)),
    createDrawState({ winners: originals }),
    createDrawState(confirmedSavedDraw(originals, { amazon: '01' }, { locked: true })),
    createDrawState(confirmedSavedDraw(originals, { amazon: '01' }, { replacements: { amazon: '12' }, locked: true })),
  ]
  for (const initial of unfinished) {
    const result = onSlide(initial, 'finale-results')
    assert.equal(getDrawView(result).isComplete, false)
    const next = dispatch(result, 'NEXT', { hasPhotos: true })
    assert.equal(currentSlide(next).id, 'finale-results')
    assert.equal(next.holdingMode, null)
    assert.equal(next.message, 'Complete the remaining awards before starting the photo slideshow.')
    assert.equal(next.winners, result.winners)
    assert.equal(next.finale, result.finale)
    assert.equal(next.dialog, null)
  }
})

test('contenders are readonly and confirmed choices cannot be unlocked, toggled, edited or cleared', () => {
  const reviewed = resolveRounds({ amazon: 'enter' }).state
  for (const state of [reviewed, dispatch(reviewed, 'LOCK_CHOICES')]) {
    for (const type of ['UNLOCK_CHOICES', 'TOGGLE_CHOICE', 'EDIT_DECISION']) {
      assert.equal(dispatch(state, type, { prizeId: 'amazon' }), state)
    }
    const original = onSlide(state, 'amazon', 4)
    const refused = dispatch(original, 'OPEN_WINNER')
    assert.equal(refused.dialog, null)
    assert.match(refused.message, /final/)
    assert.deepEqual(refused.finale, state.finale)
    const forgedDialog = { ...original, dialog: 'amazon' }
    assert.deepEqual(dispatch(forgedDialog, 'CLEAR_WINNER').winners, state.winners)
    assert.equal(validateWinner(currentSlide(original), '01', original).ok, false)
  }
})

test('every original or replacement selection uses up that attendee’s single Fast 7 opportunity', () => {
  let state = createDrawState(confirmedSavedDraw({ amazon: '01' }, { amazon: '01' }, { replacements: { amazon: '12' } }))
  const next = slides.find(({ id }) => id === 'rm-williams')
  for (const number of ['01', '12']) assert.equal(validateWinner(next, number, state).ok, false)
  assert.equal(validateWinner(next, '13', state).ok, true)
  state = createDrawState({ winners: { amazon: '01' }, finale: { version: 1, selections: {}, locked: false,
    decisions: { amazon: { number: '01', choice: 'forfeit' } }, originalWinners: { amazon: '01' }, replacements: {} } })
  assert.equal(validateWinner(next, '01', state).ok, false, 'Timeout still consumes the original opportunity')
})

test('John awards do not exclude a person from original Fast 7 selection', () => {
  const state = createDrawState({ winners: { 'john-philp-1': '08' } })
  assert.equal(validateWinner(slides.find(({ id }) => id === 'amazon'), '08', state).ok, true)
})

test('reload preserves locked authoritative originals, replacements, forfeits and Grand Prize awards', () => {
  let state = resolveRounds({ amazon: 'enter', 'delonghi-coffee': 'forfeit' }, { winners: { 'john-philp-1': '08' } }).state
  state = dispatch(state, 'LOCK_CHOICES')
  state = advanceTo(state, (draw) => draw.dialog === 'finale-grand')
  state = announce(state, '01')
  const restored = createDrawState(JSON.parse(JSON.stringify({ winners: { ...state.winners, amazon: '63' }, finale: state.finale })))
  assert.deepEqual(restored.winners, state.winners)
  assert.deepEqual(restored.finale, state.finale)
  assert.equal(restored.slideIndex, 0)
  assert.equal(restored.beat, 0)
  assert.equal(getDrawView(restored).isComplete, true)
  assert.equal(currentSlide(dispatch(restored, 'END')).type, 'results')
})

test('holding and text controls preserve the exact slide, beat and decisions', () => {
  const before = resolveRounds().state
  let state = dispatch(before, 'TOGGLE_HOLDING')
  assert.equal(dispatch(state, 'NEXT'), state)
  assert.equal(dispatch(state, 'BACK'), state)
  state = dispatch(dispatch(state, 'TOGGLE_TEXT'), 'RESUME')
  assert.equal(state.textHidden, true)
  assert.equal(state.slideIndex, before.slideIndex)
  assert.equal(state.beat, before.beat)
  assert.deepEqual(state.winners, before.winners)
  assert.deepEqual(state.finale, before.finale)
})

test('End cannot lock or finish unresolved rounds and reset clears the full draw', () => {
  const pending = dispatch(createDrawState(), 'END')
  assert.equal(currentSlide(pending).type, 'choices')
  assert.equal(dispatch(pending, 'LOCK_CHOICES').finale.locked, false)
  assert.equal(dispatch(pending, 'NEXT').slideIndex, pending.slideIndex)
  assert.equal(getDrawView(pending).isComplete, false)
  const reviewed = resolveRounds({ amazon: 'enter' }).state
  const locked = dispatch(reviewed, 'LOCK_CHOICES')
  const grand = dispatch(locked, 'END')
  assert.equal(currentSlide(grand).id, 'finale-grand')
  assert.equal(grand.dialog, null)
  assert.equal(grand.beat, 2)
  assert.deepEqual(dispatch(grand, 'RESET'), createDrawState())
})

test('numeric entry normalizes roster numbers and rejects removed or malformed input', () => {
  assert.equal(contestantNumber(' 1 '), '01')
  assert.equal(contestantNumber('63'), '63')
  for (const value of ['0', '00', '11', '40', '59', '64', '65', '66', '100', '1.0', '-1', 'abc', '', null]) assert.equal(contestantNumber(value), null)
})
