import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer, getDrawView } from '../src/features/draw/model/drawState.js'
import { nextAutoRevealBeat } from '../src/features/draw/model/autoReveal.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const currentSlide = (state) => slides[state.slideIndex]
const onSlide = (state, id) => ({ ...state, slideIndex: slides.findIndex((slide) => slide.id === id), beat: 0 })
const winners = {
  ...Object.fromEntries(prizes.map(({ id }, index) => [id, String(index + 1).padStart(2, '0')])),
  'john-philp-1': '08',
}
const savedDraw = () => createDrawState(confirmedSavedDraw(winners, { amazon: '01' }, {
  replacements: { amazon: '11' }, locked: true, grandWinner: '01',
}))

test('the AI Competition Winner is a single manual award between John and contender confirmation', () => {
  const index = slides.findIndex(({ id }) => id === 'ai-competition-winner')
  assert.ok(index > 0)
  const award = slides[index]
  assert.equal(slides[index - 1].id, 'john-prize-winners')
  assert.equal(slides[index + 1].id, 'finale-choices')
  assert.equal(slides[index + 2].id, 'this-is-the-big-one')
  assert.equal(slides[index + 3].id, 'finale-offer')
  assert.equal(award.type, 'ai-award')
  assert.equal(award.lastBeat, 0)
  assert.deepEqual(award.heading, ['AI Competition Winner'])
  assert.equal(nextAutoRevealBeat(award, 0), null)
  assert.equal(award.prizeId, undefined)
  assert.equal(award.redrawOf, undefined)
  assert.equal(award.isGrand, undefined)
})

test('Next and Back visit the AI award without altering saved prizes, decisions or the Grand Prize winner', () => {
  const john = onSlide(savedDraw(), 'john-prize-winners')
  const savedAwards = structuredClone({ winners: john.winners, finale: john.finale })
  const award = dispatch(john, 'NEXT')
  const contenders = dispatch(award, 'NEXT')
  const anticipation = dispatch(contenders, 'NEXT')
  const offer = dispatch(anticipation, 'NEXT')
  const returnedAnticipation = dispatch(offer, 'BACK')
  const returnedContenders = dispatch(returnedAnticipation, 'BACK')
  const returnedAward = dispatch(returnedContenders, 'BACK')
  const returnedJohn = dispatch(returnedAward, 'BACK')
  const visited = [award, contenders, anticipation, offer, returnedAnticipation, returnedContenders, returnedAward, returnedJohn]
  assert.deepEqual(visited.map((state) => currentSlide(state).id), [
    'ai-competition-winner', 'finale-choices', 'this-is-the-big-one', 'finale-offer',
    'this-is-the-big-one', 'finale-choices', 'ai-competition-winner', 'john-prize-winners',
  ])
  for (const state of visited) {
    assert.equal(state.beat, 0)
    assert.equal(state.holdingMode, null)
    assert.equal(state.winners, john.winners)
    assert.equal(state.finale, john.finale)
    assert.deepEqual({ winners: state.winners, finale: state.finale }, savedAwards)
    assert.equal(Object.hasOwn(state.winners, 'ai-competition-winner'), false)
  }
})

test('the AI award cannot open a draw or decision and remains manual through a pause', () => {
  const award = onSlide(savedDraw(), 'ai-competition-winner')
  const view = getDrawView(award)
  assert.equal(view.winner, undefined)
  assert.equal(view.decision, null)
  assert.equal(view.dialogSlide, null)
  for (const action of [
    { type: 'OPEN_WINNER' },
    { type: 'START_WINNER_REVEAL' },
    { type: 'ANNOUNCE_WINNER' },
    { type: 'COMMIT_DECISION', choice: 'enter' },
    { type: 'AUTO_REVEAL', expectedState: award, slideId: currentSlide(award).id, beat: 0 },
  ]) assert.equal(drawReducer(award, action), award)

  const holding = dispatch(award, 'TOGGLE_HOLDING')
  assert.equal(currentSlide(holding).id, 'ai-competition-winner')
  assert.equal(dispatch(holding, 'NEXT'), holding)
  assert.equal(dispatch(holding, 'BACK'), holding)
  const resumed = dispatch(holding, 'RESUME')
  assert.equal(currentSlide(resumed).id, 'ai-competition-winner')
  assert.equal(resumed.beat, 0)
  assert.equal(resumed.winners, award.winners)
  assert.equal(resumed.finale, award.finale)
  assert.equal(currentSlide(dispatch(resumed, 'NEXT')).id, 'finale-choices')
})
