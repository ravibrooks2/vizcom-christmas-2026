import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { prizes } from '../src/data/prizes.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import {
  FINALE_OFFER_INTRO_DELAY_MS,
  FINALE_OFFER_FADE_SECONDS,
  FINALE_OFFER_MOVE_SECONDS,
  canAutoRevealFinaleOffer,
  getFinaleOfferIntroPose,
  getFinaleOfferFinalPose,
} from '../src/features/finale/model/finaleOfferEntrance.js'
import { scheduleFinaleOfferReveal } from '../src/features/finale/hooks/useFinaleOfferMotion.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const slideFor = (state) => slides[state.slideIndex]
const entranceAction = (state) => ({
  type: 'AUTO_REVEAL_FINALE_OFFER', expectedState: state, slideId: slideFor(state).id, beat: state.beat,
})
const stateOn = (id = 'finale-offer', beat = 0, saved = {}) => ({
  ...createDrawState(saved), slideIndex: slides.findIndex((slide) => slide.id === id), beat,
})

function fakeVisibility(hidden = false) {
  const visibility = new EventTarget()
  visibility.hidden = hidden
  visibility.setHidden = (value) => {
    visibility.hidden = value
    visibility.dispatchEvent(new Event('visibilitychange'))
  }
  return visibility
}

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

test('both idle centered Grand Prize reveals share the automatic entrance', () => {
  assert.equal(FINALE_OFFER_INTRO_DELAY_MS, 1800)
  assert.equal(FINALE_OFFER_FADE_SECONDS, 0.65)
  assert.equal(FINALE_OFFER_MOVE_SECONDS, 1.1)
  const ready = stateOn()
  assert.equal(canAutoRevealFinaleOffer(slideFor(ready), ready), true)
  for (const slide of slides) {
    if (slide.type === 'offer') {
      assert.equal(canAutoRevealFinaleOffer(slide, ready), true, slide.id)
      assert.equal(slide.lastBeat, 1)
      assert.equal(slide.theme, 'finale-offer')
      continue
    }
    assert.equal(canAutoRevealFinaleOffer(slide, ready), false, slide.id)
  }
  assert.equal(canAutoRevealFinaleOffer({ ...slideFor(ready), type: 'intro' }, ready), false)
  for (const unavailable of [
    { beat: 1 }, { beat: -1 }, { holdingMode: 'placeholders' }, { dialog: 'amazon' },
    { winnerEntryPending: {} }, { winnerDockPending: {} }, { winnerReveal: {} },
  ]) assert.equal(canAutoRevealFinaleOffer(slideFor(ready), { ...ready, ...unavailable }), false)
})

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

test('automatic entrance reveals the prize on the same offer without changing draw results', () => {
  const winners = Object.fromEntries(prizes.map((prize, index) => [prize.id, String(index + 1).padStart(2, '0')]))
  const ready = stateOn('finale-offer', 0, { winners })
  const revealed = drawReducer(ready, entranceAction(ready))
  assert.equal(revealed.slideIndex, ready.slideIndex)
  assert.equal(revealed.beat, 1)
  assert.equal(revealed.winners, ready.winners)
  assert.equal(revealed.finale, ready.finale)
  assert.equal(revealed.dialog, null)
  assert.equal(drawReducer(revealed, entranceAction(revealed)), revealed, 'The entrance never opens the choice board automatically')
  assert.equal(slideFor(dispatch(revealed, 'NEXT')).id, 'finale-results', 'The late reveal precedes results when nobody entered the grand draw')
})

test('the early reveal shares the offer sequence and continues to Let’s begin', () => {
  const ready = stateOn('mystery-grand-prize')
  const revealed = drawReducer(ready, entranceAction(ready))
  assert.equal(revealed.slideIndex, ready.slideIndex)
  assert.equal(revealed.beat, 1)
  assert.equal(revealed.winners, ready.winners)
  assert.equal(revealed.finale, ready.finale)
  assert.equal(revealed.dialog, null)
  assert.equal(slideFor(dispatch(revealed, 'NEXT')).id, 'lets-begin')

  const manual = dispatch(ready, 'NEXT')
  assert.equal(slideFor(manual).id, 'mystery-grand-prize')
  assert.equal(manual.beat, 1, 'Next can start the shared prize entrance early')
  const centered = dispatch(manual, 'BACK')
  assert.equal(centered.beat, 0)
  assert.equal(drawReducer(centered, entranceAction(ready)), centered, 'A revisited title rejects the old timer')
  assert.equal(drawReducer(centered, entranceAction(centered)).beat, 1)
  assert.equal(slideFor(dispatch(centered, 'BACK')).id, 'john-prizes-intro')

  const returned = dispatch(dispatch(revealed, 'NEXT'), 'BACK')
  assert.equal(slideFor(returned).id, 'mystery-grand-prize')
  assert.equal(returned.beat, 1, 'Returning from the next slide restores the completed reveal')
})

test('manual Next can reveal early, while Back restores a fresh centered title', () => {
  const ready = stateOn()
  const stale = entranceAction(ready)
  const revealed = dispatch(ready, 'NEXT')
  assert.equal(revealed.beat, 1)
  assert.equal(slideFor(revealed).id, 'finale-offer')
  assert.equal(drawReducer(revealed, stale), revealed)
  const centered = dispatch(revealed, 'BACK')
  assert.equal(centered.beat, 0)
  assert.equal(drawReducer(centered, stale), centered, 'Returning to the same beat requires a fresh entrance timer')
  assert.equal(drawReducer(centered, entranceAction(centered)).beat, 1)
})

test('late or mismatched entrance callbacks cannot act after navigation, holding or reset', () => {
  const ready = stateOn()
  const action = entranceAction(ready)
  for (const changed of [
    { ...action, expectedState: undefined }, { ...action, expectedState: { ...ready } },
    { ...action, slideId: 'finale-grand' }, { ...action, beat: 1 },
  ]) assert.equal(drawReducer(ready, changed), ready)
  for (const state of [
    dispatch(ready, 'HOME'), dispatch(ready, 'RESET'), dispatch(ready, 'BACK'),
    dispatch(ready, 'TOGGLE_HOLDING'), dispatch(dispatch(ready, 'TOGGLE_HOLDING'), 'RESUME'),
  ]) assert.equal(drawReducer(state, action), state)
  for (const slide of slides) {
    if (slide.type === 'offer') continue
    const state = stateOn(slide.id)
    assert.equal(drawReducer(state, entranceAction(state)), state)
  }
})

test('reveal timers cannot cross between the two Grand Prize appearances or survive holding', () => {
  const early = stateOn('mystery-grand-prize'), late = stateOn('finale-offer')
  assert.equal(drawReducer(late, entranceAction(early)), late)
  assert.equal(drawReducer(early, entranceAction(late)), early)
  const held = dispatch(early, 'TOGGLE_HOLDING')
  assert.equal(drawReducer(held, entranceAction(early)), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(drawReducer(resumed, entranceAction(early)), resumed)
  assert.equal(drawReducer(resumed, entranceAction(resumed)).beat, 1)
})

test('the centered title completes its fade before the full 1800ms hold and reveals the prize once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let reveals = 0
  const cancel = scheduleFinaleOfferReveal(() => { reveals += 1 }, fakeVisibility())
  t.after(cancel)
  t.mock.timers.tick(650)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1799)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
  t.mock.timers.tick(10000)
  assert.equal(reveals, 1)
})

test('reduced motion skips the fade while retaining the full centered title hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let reveals = 0
  const cancel = scheduleFinaleOfferReveal(() => { reveals += 1 }, fakeVisibility(), 0)
  t.after(cancel)
  t.mock.timers.tick(1799)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
})

test('hidden tabs wait and receive a fresh title-reading delay when shown', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility(true)
  let reveals = 0
  const cancel = scheduleFinaleOfferReveal(() => { reveals += 1 }, visibility)
  t.after(cancel)
  t.mock.timers.tick(10000)
  assert.equal(reveals, 0)
  visibility.setHidden(false)
  t.mock.timers.tick(1700)
  visibility.setHidden(true)
  t.mock.timers.tick(10000)
  assert.equal(reveals, 0)
  visibility.setHidden(false)
  t.mock.timers.tick(2449)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
})

test('cancelling the entrance removes both the timer and visibility restarts', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility()
  let reveals = 0
  const cancel = scheduleFinaleOfferReveal(() => { reveals += 1 }, visibility)
  t.mock.timers.tick(2400)
  cancel()
  visibility.setHidden(true)
  visibility.setHidden(false)
  t.mock.timers.tick(10000)
  assert.equal(reveals, 0)
})
