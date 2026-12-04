import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { prizes } from '../src/data/prizes.js'
import { createDrawState, drawReducer, getDrawView, validateWinner } from '../src/features/draw/model/drawState.js'
import { autoRevealSource } from '../src/features/draw/model/autoReveal.js'
import {
  getFinaleOfferIntroPose,
  getFinaleOfferFinalPose,
} from '../src/features/finale/model/finaleOfferEntrance.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const slideFor = (state) => slides[state.slideIndex]
const legacyEntranceAction = (state) => ({
  type: 'AUTO_REVEAL_FINALE_OFFER', expectedState: state, slideId: slideFor(state).id, beat: state.beat,
})
const stateOn = (id = 'mystery-grand-prize', beat = 0, saved = {}) => ({
  ...createDrawState(saved), slideIndex: slides.findIndex((slide) => slide.id === id), beat,
})
const offerIds = ['mystery-grand-prize']
const winners = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
const keptDraw = () => confirmedSavedDraw(winners, {}, { locked: true })

function geometry({ width = 1920, height = 1080, scale = 0.5, headingWidth = 2860, headingHeight = 900 } = {}) {
  const slideBounds = { left: 37, top: 23, width, height, bottom: 23 + height }
  const contentBounds = { left: 100, top: 70, width: 3200 * scale }
  const slide = { getBoundingClientRect: () => slideBounds }
  const content = { offsetWidth: 3200, getBoundingClientRect: () => contentBounds }
  const heading = { offsetLeft: 170, offsetTop: 0, offsetWidth: headingWidth, offsetHeight: headingHeight }
  const prize = { offsetLeft: 285, offsetTop: headingHeight + 100, offsetWidth: 2630, offsetHeight: 1480 }
  return { slide, content, heading, prize, slideBounds, contentBounds, scale }
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${message}: ${actual} versus ${expected}`)
}

test('intro geometry centers the enlarged heading and places the prize below the screen at different scales', () => {
  for (const options of [
    {},
    { width: 3840, height: 2160, scale: 0.72 },
    { width: 3440, height: 1440, scale: 0.41 },
    { width: 390, height: 844, scale: 1, headingWidth: 340, headingHeight: 150 },
    { width: 720, height: 360, scale: 0.5, headingWidth: 1200, headingHeight: 800 },
  ]) {
    const fixture = geometry(options)
    const { slide, content, heading, prize, slideBounds, contentBounds, scale } = fixture
    const pose = getFinaleOfferIntroPose(slide, content, heading, prize)
    assert.ok(pose)
    near(contentBounds.left + (heading.offsetLeft + heading.offsetWidth / 2 + pose.heading.x) * scale,
      slideBounds.left + slideBounds.width / 2, 'Heading horizontal center')
    near(contentBounds.top + (heading.offsetTop + heading.offsetHeight / 2 + pose.heading.y) * scale,
      slideBounds.top + slideBounds.height / 2, 'Heading vertical center')
    assert.ok(pose.heading.scale > 0 && pose.heading.scale <= 1.6)
    assert.ok(heading.offsetWidth * scale * pose.heading.scale <= slideBounds.width * 0.88 + 1e-7)
    assert.ok(heading.offsetHeight * scale * pose.heading.scale <= slideBounds.height * 0.7 + 1e-7)
    assert.ok(contentBounds.top + (prize.offsetTop + pose.prizeY) * scale >= slideBounds.bottom + 64 * scale - 1e-7)
  }
  const roomy = geometry({ width: 3840, height: 2160, scale: 0.5 })
  assert.equal(getFinaleOfferIntroPose(roomy.slide, roomy.content, roomy.heading, roomy.prize).heading.scale, 1.6)
})

test('unmeasurable layout does not produce invalid transforms', () => {
  const fixture = geometry()
  assert.equal(getFinaleOfferIntroPose(null, fixture.content, fixture.heading, fixture.prize), null)
  for (const [target, property] of [
    ['slideBounds', 'width'], ['slideBounds', 'height'], ['contentBounds', 'width'],
    ['content', 'offsetWidth'], ['heading', 'offsetWidth'], ['heading', 'offsetHeight'],
    ['prize', 'offsetWidth'], ['prize', 'offsetHeight'],
  ]) {
    for (const value of [0, NaN]) {
      const next = geometry()
      next[target][property] = value
      assert.equal(getFinaleOfferIntroPose(next.slide, next.content, next.heading, next.prize), null)
    }
  }
})

test('the final Grand Prize image exactly matches the ordinary prize rectangle at every canvas scale', () => {
  for (const options of [
    {},
    { width: 3840, height: 2160, scale: 0.72 },
    { width: 3440, height: 1440, scale: 0.41 },
    { width: 390, height: 844, scale: 1, headingWidth: 340, headingHeight: 150 },
    { width: 720, height: 360, scale: 0.5, headingWidth: 1200, headingHeight: 800 },
  ]) {
    const { slide, content, heading, prize, slideBounds, contentBounds, scale } = geometry(options)
    const width = Math.min(slideBounds.width * 0.7,
      slideBounds.height * 0.62 * prize.offsetWidth / prize.offsetHeight)
    const target = {
      left: slideBounds.left + (slideBounds.width - width) / 2,
      top: slideBounds.top + slideBounds.height * 0.32,
      width,
      height: width * prize.offsetHeight / prize.offsetWidth,
    }
    const pose = getFinaleOfferFinalPose(slide, content, heading, prize, target)
    const actualWidth = prize.offsetWidth * scale * pose.prize.scale
    const actualHeight = prize.offsetHeight * scale * pose.prize.scale
    const actualCenterX = contentBounds.left +
      (prize.offsetLeft + prize.offsetWidth / 2 + pose.prize.x) * scale
    const actualCenterY = contentBounds.top +
      (prize.offsetTop + prize.offsetHeight / 2 + pose.prize.y) * scale
    near(actualWidth, target.width, 'Matched prize width')
    near(actualHeight, target.height, 'Matched prize height')
    near(actualCenterX - actualWidth / 2, target.left, 'Matched prize left')
    near(actualCenterY - actualHeight / 2, target.top, 'Matched prize top')

    const titleHeight = heading.offsetHeight * scale * pose.heading.scale
    const titleWidth = heading.offsetWidth * scale * pose.heading.scale
    const titleCenterY = contentBounds.top +
      (heading.offsetTop + heading.offsetHeight / 2 + pose.heading.y) * scale
    const titleCenterX = contentBounds.left +
      (heading.offsetLeft + heading.offsetWidth / 2 + pose.heading.x) * scale
    near(titleCenterX, actualCenterX, 'Title aligns with prize center')
    assert.ok(titleCenterY - titleHeight / 2 >= slideBounds.top + 64 * scale - 1e-7,
      'Title stays inside the top of the slide')
    assert.ok(titleCenterY + titleHeight / 2 <= target.top - 48 * scale + 1e-7,
      'Title leaves the required gap above the prize')
    assert.ok(titleWidth <= target.width * 0.88 + 1e-7)
    assert.ok(pose.heading.scale <= 1 && pose.heading.scale > 0,
      'The final title shrinks as needed instead of shrinking the prize')
  }
})

test('missing or unmeasurable matching layouts retain a valid final composition', () => {
  const fixture = geometry()
  const identity = { heading: { x: 0, y: 0, scale: 1 }, prize: { x: 0, y: 0, scale: 1 } }
  assert.deepEqual(getFinaleOfferFinalPose(fixture.slide, fixture.content, fixture.heading, fixture.prize, null), identity)
  fixture.heading.offsetWidth = 0
  assert.deepEqual(getFinaleOfferFinalPose(fixture.slide, fixture.content, fixture.heading, fixture.prize,
    { left: 300, top: 400, width: 1200, height: 675 }), identity)
})

test('the earlier Grand Prize introduction retains its manual reveal as the only offer slide', () => {
  assert.deepEqual(slides.filter(({ type }) => type === 'offer').map(({ id }) => id), offerIds)
  for (const id of offerIds) {
    const ready = stateOn(id)
    assert.equal(slideFor(ready).lastBeat, 1)
    assert.equal(autoRevealSource(slideFor(ready), 0), null)
    assert.equal(autoRevealSource(slideFor(ready), 1), null)
    for (let attempt = 0; attempt < 3; attempt += 1) {
      assert.equal(drawReducer(ready, legacyEntranceAction(ready)), ready)
      assert.equal(dispatch(ready, 'AUTO_REVEAL', {
        expectedState: ready, slideId: id, beat: 0,
      }), ready, 'Neither old offer timers nor ordinary text timers reveal the prize')
    }
  }
})

test('Next reveals the prize on the same offer and a second Next continues without changing awards', () => {
  for (const [id, destination] of [
    ['mystery-grand-prize', 'lets-begin'],
  ]) {
    const ready = stateOn(id, 0, keptDraw())
    const snapshot = structuredClone({ winners: ready.winners, finale: ready.finale })
    const revealed = dispatch(ready, 'NEXT')
    assert.equal(slideFor(revealed).id, id)
    assert.equal(revealed.beat, 1, 'The first Next reveals artwork without leaving the offer')
    assert.equal(revealed.dialog, null)
    assert.equal(revealed.winners, ready.winners)
    assert.equal(revealed.finale, ready.finale)
    assert.equal(drawReducer(revealed, legacyEntranceAction(revealed)), revealed)
    const continued = dispatch(revealed, 'NEXT')
    assert.equal(slideFor(continued).id, destination)
    assert.deepEqual({ winners: continued.winners, finale: continued.finale }, snapshot)
  }
})

test('the late Grand Prize artwork and number selector share one eligible draw and announce its winner', () => {
  const contenders = stateOn('finale-choices', 0, confirmedSavedDraw(winners, { amazon: '01' }, {
    replacements: { amazon: '12' }, locked: true,
  }))
  const ready = dispatch(contenders, 'NEXT')
  assert.equal(slideFor(ready).id, 'finale-grand')
  assert.equal(slideFor(ready).presentation, 'grand-prize-offer')
  assert.equal(ready.beat, 2)
  assert.equal(ready.dialog, null)
  assert.equal(ready.winnerEntryPending, null)
  assert.equal(slides.some(({ id }) => id === 'finale-offer'), false,
    'The repeated standalone Grand Prize offer is removed from navigation')
  const snapshot = structuredClone({ winners: ready.winners, finale: ready.finale })

  const docking = dispatch(ready, 'NEXT')
  assert.equal(slideFor(docking).id, 'finale-grand')
  assert.deepEqual(docking.winnerEntryPending, { slideId: 'finale-grand', beat: 2 })
  assert.equal(docking.dialog, null, 'The slot selector waits for the prize to dock')
  const opened = dispatch(docking, 'COMPLETE_WINNER_ENTRY', { expectedTransition: docking.winnerEntryPending })
  assert.equal(opened.dialog, 'finale-grand')
  assert.equal(slideFor(opened).id, slideFor(ready).id)
  for (const number of ['02', '12']) {
    const invalid = dispatch(opened, 'CHANGE_INPUT', { value: number })
    assert.equal(validateWinner(slideFor(invalid), number, invalid).ok, false,
      'Only confirmed RISK IT entrants can win, excluding kept and replacement winners')
    assert.equal(dispatch(invalid, 'START_WINNER_REVEAL'), invalid)
    assert.equal(dispatch(invalid, 'ANNOUNCE_WINNER'), invalid)
    assert.deepEqual({ winners: invalid.winners, finale: invalid.finale }, snapshot)
  }

  const entered = dispatch(opened, 'CHANGE_INPUT', { value: '01' })
  const settling = dispatch(entered, 'START_WINNER_REVEAL')
  assert.ok(settling.winnerReveal)
  assert.equal(settling.finale.grandWinner, null, 'The award waits for the slot reels to settle')
  const announced = dispatch(settling, 'ANNOUNCE_WINNER', { expectedReveal: settling.winnerReveal })
  assert.equal(slideFor(announced).id, 'finale-grand')
  assert.equal(announced.dialog, null)
  assert.equal(announced.finale.grandWinner, '01')
  assert.equal(getDrawView(announced).winnerCelebration, true)
  assert.deepEqual(announced.winners, snapshot.winners)
  assert.deepEqual(announced.finale.replacements, snapshot.finale.replacements)
  assert.equal(slideFor(dispatch(announced, 'NEXT')).id, 'finale-results',
    'The winner celebration advances directly to results without another Grand Prize slide')
})

test('Back restores the centered title and a fresh Next is required to reveal again', () => {
  for (const [id, previous] of [
    ['mystery-grand-prize', 'prize-gallery'],
  ]) {
    const ready = stateOn(id, 0, keptDraw())
    const revealed = dispatch(ready, 'NEXT')
    const centered = dispatch(revealed, 'BACK')
    assert.equal(slideFor(centered).id, id)
    assert.equal(centered.beat, 0)
    assert.equal(drawReducer(centered, legacyEntranceAction(ready)), centered)
    assert.equal(drawReducer(centered, legacyEntranceAction(centered)), centered,
      'Returning to the title cannot restart an automatic reveal')
    assert.equal(dispatch(centered, 'NEXT').beat, 1)
    assert.equal(slideFor(dispatch(centered, 'BACK')).id, previous)
    const revisited = dispatch(dispatch(revealed, 'NEXT'), 'BACK')
    assert.equal(slideFor(revisited).id, id)
    assert.equal(revisited.beat, 1, 'Back from the following slide restores the completed reveal')
    assert.equal(drawReducer(revisited, legacyEntranceAction(ready)), revisited)
  }
})

test('holding, dialogs and pending transitions cannot consume the manual reveal', () => {
  for (const id of offerIds) {
    const ready = stateOn(id)
    for (const blocked of [
      { ...ready, dialog: 'amazon' },
      { ...ready, winnerEntryPending: {} },
      { ...ready, winnerDockPending: {} },
    ]) assert.equal(dispatch(blocked, 'NEXT'), blocked)
    const held = dispatch(ready, 'TOGGLE_HOLDING')
    assert.equal(dispatch(held, 'NEXT'), held)
    assert.equal(drawReducer(held, legacyEntranceAction(ready)), held)
    const resumed = dispatch(held, 'RESUME')
    assert.equal(slideFor(resumed).id, id)
    assert.equal(resumed.beat, 0)
    assert.equal(drawReducer(resumed, legacyEntranceAction(resumed)), resumed)
    assert.equal(dispatch(resumed, 'NEXT').beat, 1)
  }
})

test('obsolete offer callbacks cannot cross into the combined draw or act after navigation and reset', () => {
  const early = stateOn('mystery-grand-prize'), late = stateOn('finale-grand', 2)
  assert.equal(drawReducer(late, legacyEntranceAction(early)), late)
  assert.equal(drawReducer(early, legacyEntranceAction(late)), early)
  for (const ready of [early, late]) {
    const action = legacyEntranceAction(ready)
    for (const changed of [
      dispatch(ready, 'HOME'),
      dispatch(ready, 'RESET'),
      dispatch(ready, 'BACK'),
      dispatch(ready, 'NEXT'),
    ]) assert.equal(drawReducer(changed, action), changed)
  }
})
