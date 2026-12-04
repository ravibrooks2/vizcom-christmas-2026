import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer, getDrawView } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type) => drawReducer(state, { type })
const currentSlide = (state) => slides[state.slideIndex]
const originals = Object.fromEntries(prizes.map(({ id }, index) => [id, String(index + 1).padStart(2, '0')]))
const onContenders = (state) => ({ ...state, slideIndex: slides.findIndex(({ type }) => type === 'choices'), beat: 0 })

function reviewed(choices = {}, replacements = {}) {
  const selections = Object.fromEntries(prizes.flatMap(({ id }) => choices[id] === 'enter' ? [[id, originals[id]]] : []))
  const decisions = Object.fromEntries(prizes.map(({ id }) => [id, { number: originals[id], choice: choices[id] ?? 'keep' }]))
  return onContenders(createDrawState(confirmedSavedDraw(originals, selections, { decisions, replacements })))
}

test('Next confirms completed contenders and advances in the same action without changing awards', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' }, { amazon: '12', 'delonghi-coffee': '13' })
  const before = structuredClone(state)
  const next = dispatch(state, 'NEXT')
  assert.equal(currentSlide(next).id, 'finale-grand')
  assert.equal(next.beat, 2)
  assert.equal(next.holdingMode, null, 'The combined Grand Prize draw follows contender confirmation without holding')
  assert.equal(next.finale.locked, true)
  assert.equal(next.winners, state.winners)
  assert.deepEqual(next.finale.decisions, state.finale.decisions)
  assert.deepEqual(next.finale.replacements, state.finale.replacements)
  assert.deepEqual(next.finale.originalWinners, originals)
  assert.deepEqual(getDrawView(next).entries.map(({ number }) => number), ['01'])
  assert.deepEqual(state, before, 'Confirming the board must not mutate its prior state')

  const drawing = dispatch(next, 'NEXT')
  assert.equal(currentSlide(drawing).id, 'finale-grand')
  assert.deepEqual(drawing.winnerEntryPending, { slideId: 'finale-grand', beat: 2 },
    'The next manual step opens the selector on the same Grand Prize slide')
  assert.equal(drawing.winners, next.winners)
  assert.equal(drawing.finale, next.finale)
  let previous = dispatch(drawing, 'BACK')
  assert.equal(currentSlide(previous).id, 'finale-grand')
  assert.equal(previous.beat, 2)
  assert.equal(previous.winnerEntryPending, null)
  for (const id of ['finale-choices', 'ai-competition-winner', 'john-prize-winners', 'russell-video', 'special-thanks', 'intermission']) {
    previous = dispatch(previous, 'BACK')
    assert.equal(currentSlide(previous).id, id)
    assert.equal(previous.winners, next.winners)
    assert.equal(previous.finale, next.finale, 'Reviewing earlier awards cannot unlock or change the confirmed draw')
  }
  assert.equal(previous.beat, 2)
})

test('Next on a restored locked board preserves its originals, replacements and Grand Prize winner', () => {
  const locked = dispatch(reviewed({ amazon: 'enter' }, { amazon: '12' }), 'LOCK_CHOICES')
  const restored = onContenders(createDrawState(JSON.parse(JSON.stringify({
    winners: locked.winners, finale: { ...locked.finale, grandWinner: '01' },
  }))))
  assert.equal(restored.finale.grandWinner, '01')
  const next = dispatch(restored, 'NEXT')
  assert.equal(currentSlide(next).id, 'finale-grand')
  assert.equal(next.beat, 3)
  assert.equal(getDrawView(next).winnerCelebration, true)
  assert.equal(next.holdingMode, null)
  assert.deepEqual(next.finale, restored.finale)
  assert.equal(next.winners, restored.winners)
})

test('Next retains the same incomplete and invalid decision validation as explicit confirmation', () => {
  const missingWinner = { ...originals }
  delete missingWinner['delonghi-coffee']
  const duplicateWinners = { ...originals, 'rm-williams': originals.amazon }
  const stale = reviewed()
  stale.finale.decisions.amazon = { number: '63', choice: 'keep' }
  const cases = [
    onContenders(createDrawState(confirmedSavedDraw(missingWinner))),
    onContenders(createDrawState({ winners: originals })),
    onContenders(createDrawState(confirmedSavedDraw(duplicateWinners))),
    stale,
    reviewed({ amazon: 'enter' }),
    reviewed({ amazon: 'forfeit' }),
  ]
  for (const state of cases) {
    const blocked = dispatch(state, 'NEXT')
    const explicit = dispatch(state, 'LOCK_CHOICES')
    assert.equal(currentSlide(blocked).type, 'choices')
    assert.equal(blocked.holdingMode, null)
    assert.equal(blocked.finale.locked, false)
    assert.ok(blocked.choiceMessage)
    assert.equal(blocked.choiceMessage, explicit.choiceMessage)
    assert.deepEqual(blocked.winners, state.winners)
    assert.deepEqual(blocked.finale, explicit.finale)
  }
})

test('a locked board with changed originals cannot bypass confirmation validation on Next', () => {
  const locked = dispatch(reviewed(), 'LOCK_CHOICES')
  const changed = { ...locked, winners: { ...locked.winners, amazon: '63' } }
  const blocked = dispatch(changed, 'NEXT')
  assert.equal(currentSlide(blocked).type, 'choices')
  assert.match(blocked.choiceMessage, /original winners changed/)
  assert.deepEqual(blocked.finale, locked.finale)
})

test('no-entry draws reach results directly from contenders without another Grand Prize slide', () => {
  for (const initial of [reviewed(), reviewed({ amazon: 'forfeit' }, { amazon: '12' })]) {
    let state = { ...initial, slideIndex: slides.findIndex(({ id }) => id === 'intermission'), beat: 2 }
    assert.equal(state.finale.locked, false)
    assert.equal(state.holdingMode, null)
    const visited = [currentSlide(state).id]
    for (let step = 0; step < 20 && currentSlide(state).type !== 'results'; step += 1) {
      const next = dispatch(state, 'NEXT')
      assert.notEqual(next, state)
      state = next
      assert.equal(state.holdingMode, null, `No automatic holding screen on ${currentSlide(state).id}`)
      assert.equal(state.winners, initial.winners)
      assert.deepEqual(state.finale.decisions, initial.finale.decisions)
      assert.deepEqual(state.finale.replacements, initial.finale.replacements)
      if (visited.at(-1) !== currentSlide(state).id) visited.push(currentSlide(state).id)
      if (currentSlide(state).type === 'choices') assert.equal(state.finale.locked, false)
    }
    assert.equal(currentSlide(state).type, 'results')
    assert.deepEqual(visited, ['intermission', 'special-thanks', 'russell-video', 'john-prize-winners',
      'ai-competition-winner', 'finale-choices', 'finale-results'])
    assert.equal(visited.includes('finale-grand'), false)
    assert.deepEqual(getDrawView(state).entries, [])
    assert.equal(getDrawView(state).isComplete, true)
  }
})
