import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { nextAutoRevealBeat } from '../src/features/draw/model/autoReveal.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const currentSlide = (state) => slides[state.slideIndex]
const onSlide = (state, id, beat = 0) => ({ ...state, slideIndex: slides.findIndex((slide) => slide.id === id), beat })
const winners = {
  ...Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')])),
  'john-philp-1': '08',
}
const reviewedDraw = (overrides = {}) => onSlide(createDrawState(confirmedSavedDraw(winners, { amazon: '01' }, {
  replacements: { amazon: '11' }, ...overrides,
})), 'finale-choices')
const lockedDraw = () => dispatch(reviewedDraw(), 'LOCK_CHOICES')
const thankYouTeaser = (state = reviewedDraw()) => dispatch(onSlide(state, 'intermission', 2), 'NEXT')

test('Next confirms completed contenders and opens the big-one announcement without a holding screen', () => {
  const reviewed = reviewedDraw()
  const automatic = dispatch(reviewed, 'NEXT')
  assert.equal(currentSlide(automatic).id, 'this-is-the-big-one')
  assert.equal(automatic.holdingMode, null)
  assert.equal(automatic.finale.locked, true)
  assert.equal(reviewed.finale.locked, false)

  const locked = dispatch(reviewed, 'LOCK_CHOICES')
  assert.equal(locked.finale.locked, true)
  assert.deepEqual(automatic.finale, locked.finale, 'Next uses the same confirmation rules as the compatibility action')
  const anticipation = dispatch(locked, 'NEXT')
  assert.equal(anticipation.holdingMode, null)
  assert.equal(currentSlide(anticipation).id, 'this-is-the-big-one')
  assert.equal(anticipation.beat, 0)
  assert.equal(anticipation.winners, locked.winners)
  assert.equal(anticipation.finale, locked.finale)
  assert.equal(anticipation.intermissionHoldingStarted, false, 'The earlier breather timer remains independent')
  const offer = dispatch(anticipation, 'NEXT')
  assert.equal(currentSlide(offer).id, 'finale-offer')
  assert.equal(offer.winners, locked.winners)
  assert.equal(offer.finale, locked.finale)
})

test('the completed breather opens the thank-you teaser before contender confirmation', () => {
  const reviewed = reviewedDraw()
  const teaser = thankYouTeaser(reviewed)
  assert.equal(currentSlide(teaser).id, 'special-thanks')
  assert.equal(teaser.beat, 0)
  assert.equal(teaser.holdingMode, null)
  assert.equal(teaser.finale.locked, false)
  assert.equal(teaser.winners, reviewed.winners)
  assert.equal(teaser.finale, reviewed.finale)
})

test('a manual pause keeps the thank-you teaser unadvanced', () => {
  const teaser = thankYouTeaser()
  const holding = dispatch(teaser, 'TOGGLE_HOLDING')
  assert.equal(holding.holdingMode, 'placeholders')
  assert.equal(currentSlide(holding).id, 'special-thanks')
  assert.equal(holding.beat, teaser.beat)
  assert.equal(holding.winners, teaser.winners)
  assert.equal(holding.finale, teaser.finale)
  for (let attempt = 0; attempt < 3; attempt += 1) assert.equal(dispatch(holding, 'NEXT'), holding)
  assert.equal(dispatch(holding, 'BACK'), holding)
  assert.equal(dispatch(holding, 'AUTO_REVEAL', {
    expectedState: holding, slideId: currentSlide(holding).id, beat: holding.beat,
  }), holding)
})

test('Resume and H restore a manually paused thank-you teaser, then Next goes directly to John', () => {
  const holding = dispatch(thankYouTeaser(), 'TOGGLE_HOLDING')
  for (const type of ['RESUME', 'TOGGLE_HOLDING']) {
    let state = dispatch(holding, type)
    assert.equal(state.holdingMode, null)
    assert.equal(currentSlide(state).id, 'special-thanks')
    assert.equal(state.beat, 0)
    assert.equal(state.winners, holding.winners)
    assert.equal(state.finale, holding.finale)
    const teaser = state
    assert.equal(dispatch(teaser, 'AUTO_REVEAL', {
      expectedState: teaser, slideId: currentSlide(teaser).id, beat: teaser.beat,
    }), teaser, 'The announcement waits for the presenter')
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, 'john-prize-winners')
    assert.equal(state.beat, 0)
    assert.equal(state.holdingMode, null, 'No second holding screen interrupts the thank-you and John slides')
    assert.equal(dispatch(state, 'AUTO_REVEAL', {
      expectedState: state, slideId: currentSlide(state).id, beat: state.beat,
    }), state, 'John’s complete giveaway waits for manual navigation')
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, 'ai-competition-winner')
    assert.equal(state.holdingMode, null)
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, 'finale-choices')
    assert.equal(state.finale.locked, false, 'The contender review follows both special award slides')
    assert.equal(state.holdingMode, null)
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, 'this-is-the-big-one')
    assert.equal(state.finale.locked, true)
    assert.equal(state.holdingMode, null)
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, 'finale-offer')
    assert.equal(state.holdingMode, null)
  }
})

test('Back, End and repeated forward visits never insert a holding screen', () => {
  const locked = lockedDraw()
  const ended = dispatch(locked, 'END')
  assert.equal(currentSlide(ended).id, 'finale-grand')
  assert.equal(ended.holdingMode, null)

  let state = dispatch(onSlide(locked, 'finale-offer'), 'BACK')
  assert.equal(currentSlide(state).id, 'this-is-the-big-one')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'finale-choices')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'ai-competition-winner')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'john-prize-winners')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'special-thanks')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'intermission')
  assert.equal(state.beat, 2)
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'special-thanks')
  assert.equal(state.beat, 0)
  assert.equal(state.holdingMode, null)
})

test('the thank-you teaser and manual pause preserve saved awards through the transition to John', () => {
  const restored = reviewedDraw({ locked: true, grandWinner: '01' })
  assert.equal(restored.finale.grandWinner, '01')
  const snapshot = structuredClone({ winners: restored.winners, finale: restored.finale })
  const teaser = thankYouTeaser(restored)
  assert.equal(teaser.holdingMode, null)
  const holding = dispatch(teaser, 'TOGGLE_HOLDING')
  const resumed = dispatch(holding, 'RESUME')
  const john = dispatch(resumed, 'NEXT')
  assert.equal(currentSlide(teaser).id, 'special-thanks')
  assert.equal(currentSlide(holding).id, 'special-thanks')
  assert.equal(currentSlide(resumed).id, 'special-thanks')
  assert.equal(currentSlide(john).id, 'john-prize-winners')
  assert.equal(john.holdingMode, null)
  for (const state of [teaser, holding, resumed, john]) {
    assert.equal(state.beat, 0)
    assert.equal(state.winners, restored.winners)
    assert.equal(state.finale, restored.finale)
    assert.deepEqual({ winners: state.winners, finale: state.finale }, snapshot)
  }
})

test('the spoiler-free thank-you teaser is immediately before John and has no timed reveals', () => {
  const index = slides.findIndex(({ id }) => id === 'special-thanks')
  assert.ok(index > 0)
  const teaser = slides[index]
  assert.equal(slides[index - 1].id, 'intermission')
  assert.equal(slides[index + 1].id, 'john-prize-winners')
  assert.equal(teaser.type, 'thank-you')
  assert.equal(teaser.lastBeat, 0)
  assert.equal(teaser.holdingBefore, undefined)
  assert.equal(slides[index + 1].holdingBefore, undefined)
  assert.deepEqual(teaser.heading, ['A special thank you to…'])
  assert.deepEqual([teaser.intro, ...(teaser.caption || [])].filter(Boolean), [],
    'No identifying details accompany the teaser')
  assert.equal(nextAutoRevealBeat(teaser, 0), null)
})

test('no slide inserts an automatic holding screen before its content', () => {
  for (const slide of slides) assert.equal(slide.holdingBefore, undefined, slide.id)
})

test('John’s giveaway is one authored composition between the teaser and AI competition award', () => {
  const index = slides.findIndex(({ id }) => id === 'john-prize-winners')
  const john = slides[index]
  assert.equal(slides[index - 1].id, 'special-thanks')
  assert.equal(slides[index + 1].id, 'ai-competition-winner')
  assert.equal(john.type, 'john-giveaway')
  assert.equal(john.lastBeat, 0)
  assert.equal(john.intro, undefined)
  assert.deepEqual(john.heading, ['JOHN’S CHRISTMAS GIVEAWAYS'])
  assert.equal(nextAutoRevealBeat(john, 0), null)
})
