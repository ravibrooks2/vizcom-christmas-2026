import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { AUTO_REVEAL_DELAY_MS, autoRevealSource, nextAutoRevealBeat } from '../src/features/draw/model/autoReveal.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { scheduleAutoTextReveal } from '../src/features/draw/hooks/useAutoTextReveal.js'

const currentSlide = (state) => slides[state.slideIndex]
const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const autoAction = (state) => ({ type: 'AUTO_REVEAL', slideId: currentSlide(state).id, beat: state.beat })
const revealNextText = (state) => drawReducer(state, autoAction(state))

function stateOn(id, beat = 0, saved = {}) {
  const slideIndex = slides.findIndex((slide) => slide.id === id)
  assert.notEqual(slideIndex, -1, `Expected slide ${id} to exist`)
  return { ...createDrawState(saved), slideIndex, beat }
}

function fakeVisibility(hidden = false) {
  const visibility = new EventTarget()
  visibility.hidden = hidden
  visibility.setHidden = (value) => {
    visibility.hidden = value
    visibility.dispatchEvent(new Event('visibilitychange'))
  }
  return visibility
}

test('the complete opening artwork needs no timer while eligible text keeps its timer', () => {
  const sourceAt = (id, beat) => autoRevealSource(currentSlide(stateOn(id, beat)), beat)
  assert.equal(sourceAt('title', 0), null)
  assert.equal(sourceAt('title', 1), null)
  assert.equal(sourceAt('title', 2), null)

  assert.equal(sourceAt('intermission', 0), 'timer')
  assert.equal(sourceAt('intermission', 1), 'timer')
  assert.equal(sourceAt('intermission', 2), null)
  for (const id of ['amazon', 'redraw-amazon', 'finale-grand']) {
    for (const beat of [0, 1, 2, 3, 4]) {
      assert.equal(sourceAt(id, beat), null, `${id} uses its bundled entrance and manual winner steps without a text timer`)
    }
  }
  assert.equal(sourceAt('finale-offer', 0), null)
  assert.equal(sourceAt('finale-offer', 1), null)
  assert.equal(sourceAt('finale-offer', 2), null)
  assert.equal(sourceAt('finale-offer', 3), null)
  for (const id of ['fast-seven-title', 'mystery-grand-prize', 'lets-begin', 'prize-gallery', 'john-prizes-intro', 'john-prize-winners', 'ai-competition-winner', 'decision-amazon', 'finale-choices', 'this-is-the-big-one', 'finale-results']) assert.equal(sourceAt(id, 0), null)
})

test('John’s prize introduction is one complete slide that waits for manual navigation', () => {
  let state = stateOn('john-prizes-intro')
  assert.equal(currentSlide(state).lastBeat, 0)
  assert.equal(nextAutoRevealBeat(currentSlide(state), 0), null)
  assert.equal(revealNextText(state), state, 'A text timer cannot skip John’s announcement')
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'mystery-grand-prize')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'john-prizes-intro')
  assert.equal(state.beat, 0)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'prize-gallery')
})

test('Let’s begin waits for manual Next, supports holding, and returns between Grand Prize and Amazon', () => {
  let state = dispatch(stateOn('mystery-grand-prize', 1), 'NEXT')
  assert.equal(currentSlide(state).id, 'lets-begin')
  assert.equal(currentSlide(state).lastBeat, 0)
  assert.equal(state.beat, 0)
  assert.equal(nextAutoRevealBeat(currentSlide(state), state.beat), null)
  assert.equal(revealNextText(state), state, 'The transition cannot advance itself')
  const stale = { ...autoAction(state), expectedState: state }

  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'NEXT'), held)
  assert.equal(revealNextText(held), held)
  state = dispatch(held, 'RESUME')
  assert.equal(currentSlide(state).id, 'lets-begin')
  assert.equal(drawReducer(state, stale), state, 'Resuming cannot revive an old transition timer')
  assert.equal(revealNextText(state), state)

  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'amazon', 'One Next skips directly to the first draw')
  assert.equal(state.beat, 2)
  assert.equal(state.dialog, null)
  assert.equal(drawReducer(state, stale), state)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'lets-begin')
  assert.equal(state.beat, 0)
  assert.equal(revealNextText(state), state, 'Returning keeps the complete transition manually controlled')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'mystery-grand-prize')
})

test('stale opening timers cannot advance after manual input or a return to the complete artwork', () => {
  const initial = createDrawState()
  const completion = { ...autoAction(initial), expectedState: initial }
  const advanced = dispatch(initial, 'NEXT')
  assert.equal(drawReducer(advanced, completion), advanced, 'Manual advancement invalidates an earlier opening timer')

  const holding = dispatch(initial, 'TOGGLE_HOLDING')
  assert.equal(drawReducer(holding, completion), holding, 'Holding blocks an opening timer')
  const returned = [
    ['Home', dispatch(initial, 'HOME')],
    ['Reset', dispatch(initial, 'RESET')],
    ['Back', dispatch(advanced, 'BACK')],
    ['Resume', dispatch(holding, 'RESUME')],
  ]
  for (const [reason, state] of returned) {
    assert.equal(currentSlide(state).id, 'title')
    assert.equal(state.beat, 0)
    assert.notEqual(state, initial)
    assert.equal(autoRevealSource(currentSlide(state), state.beat), null)
    assert.equal(drawReducer(state, completion), state, `${reason} must ignore stale opening timers`)

    const currentCompletion = { ...autoAction(state), expectedState: state }
    assert.equal(drawReducer(state, currentCompletion), state, 'Even a current timer cannot advance the complete opening')
  }
})

test('welcome and the combined game rules each take one manual step and ignore stale timers', () => {
  assert.equal(AUTO_REVEAL_DELAY_MS, 1200)
  let state = createDrawState()
  assert.equal(state.beat, 0)
  assert.equal(currentSlide(state).intro, undefined, 'The opening has no Get Ready text or teaser')
  assert.equal(revealNextText(state), state, 'A timer must never leave the complete welcome artwork')

  const welcomeCompletion = { ...autoAction(state), expectedState: state }
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'fast-seven-title', 'The combined game and rules starts manually after welcome')
  assert.equal(state.beat, 0, 'The new opening slides start as complete, single-step compositions')
  assert.equal(currentSlide(state).lastBeat, 0)
  assert.equal(drawReducer(state, welcomeCompletion), state, 'An old welcome timer cannot advance the combined rules')
  const rulesCompletion = { ...autoAction(state), expectedState: state }
  assert.equal(drawReducer(state, rulesCompletion), state, 'The complete combined rules never advance automatically')

  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'prize-gallery', 'One Next goes directly from the combined rules to the gallery')
  assert.equal(drawReducer(state, rulesCompletion), state, 'An old combined-rules timer cannot change the gallery')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'fast-seven-title', 'One Back returns to the complete combined rules')
  assert.equal(state.beat, 0)
  assert.equal(drawReducer(state, rulesCompletion), state, 'Returning to the combined rules does not revive a stale timer')
  assert.equal(revealNextText(state), state)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'title')
  assert.equal(state.beat, 0)
  assert.equal(revealNextText(state), state, 'Back must not schedule another opening reveal')
})

test('back moves one reveal at a time, with automatic text able to resume from the resulting beat', () => {
  let state = stateOn('intermission', 1)
  state = dispatch(state, 'BACK')
  assert.equal(state.beat, 0)
  assert.equal(currentSlide(state).id, 'intermission')
  state = revealNextText(state)
  assert.equal(state.beat, 1)

  state = revealNextText(state)
  assert.equal(state.beat, 2)
  state = dispatch(state, 'NEXT')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'intermission')
  assert.equal(state.beat, 2, 'Back from a new section restores the previous final reveal')
  assert.equal(revealNextText(state), state, 'Returning to a completed slide must not bounce into the next section')
})

test('original, returned, and grand prize entrances never need a separate automatic text beat', () => {
  for (const id of ['amazon', 'redraw-amazon', 'finale-grand']) {
    for (const beat of [0, 1, 2, 3, 4]) {
      const state = stateOn(id, beat)
      assert.equal(nextAutoRevealBeat(currentSlide(state), beat), null)
      assert.equal(revealNextText(state), state, `${id} must not schedule text, entry, or navigation independently`)
    }
  }
})

test('automatic text never announces or advances a winner, whether an award is pending or already recorded', () => {
  const pending = stateOn('amazon', 2)
  assert.equal(revealNextText(pending), pending)

  const recorded = stateOn('amazon', 2, { winners: { amazon: '01' } })
  assert.equal(revealNextText(recorded), recorded)
  const revealed = dispatch(recorded, 'NEXT')
  assert.equal(revealed.beat, 3, 'An original selection stays neutral until its decision')
  assert.equal(revealNextText(revealed), revealed)
  assert.equal(revealed.winners.amazon, '01')
})

test('the finale offer uses its own entrance while generic text timers never advance it', () => {
  let state = stateOn('finale-offer')
  assert.equal(revealNextText(state), state, 'The heading is already visible without an intro timer')
  assert.equal(revealNextText(state), state, 'The dedicated offer entrance owns its artwork timing')
  state = dispatch(state, 'NEXT')
  assert.equal(state.beat, 1)
  assert.equal(currentSlide(state).id, 'finale-offer')
  assert.equal(revealNextText(state), state, 'The artwork remains visible until manual advancement')
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'finale-results', 'After the late reveal, a draw with no grand-prize entries skips the grand draw')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'finale-offer')
  assert.equal(state.beat, 1, 'Back restores the visible artwork as the final offer reveal')

  for (const id of ['finale-choices', 'finale-results']) {
    const interactive = stateOn(id)
    assert.equal(revealNextText(interactive), interactive)
    assert.equal(nextAutoRevealBeat(currentSlide(interactive), 0), null)
  }
})

test('the big-one announcement is a single manual step that remains static through holding', () => {
  const state = stateOn('this-is-the-big-one')
  const slide = currentSlide(state)
  assert.equal(slide.type, 'finale-anticipation')
  assert.equal(slide.lastBeat, 0)
  assert.deepEqual(slide.heading, ['THIS IS THE BIG ONE'])
  assert.equal(slides[state.slideIndex - 1].id, 'finale-choices')
  assert.equal(slides[state.slideIndex + 1].id, 'finale-offer')
  assert.equal(slide.holdingBefore, undefined)
  assert.equal(nextAutoRevealBeat(slide, 0), null)
  assert.equal(revealNextText(state), state)
  assert.equal(dispatch(state, 'OPEN_WINNER'), state, 'The announcement does not open another draw')

  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'NEXT'), held)
  assert.equal(dispatch(held, 'BACK'), held)
  assert.equal(revealNextText(held), held)
  for (const type of ['RESUME', 'TOGGLE_HOLDING']) {
    const resumed = dispatch(held, type)
    assert.equal(currentSlide(resumed).id, slide.id)
    assert.equal(resumed.beat, 0)
    assert.equal(resumed.winners, state.winners)
    assert.equal(resumed.finale, state.finale)
    assert.equal(revealNextText(resumed), resumed)
    const offer = dispatch(resumed, 'NEXT')
    assert.equal(currentSlide(offer).id, 'finale-offer')
    assert.equal(offer.beat, 0)
    const returned = dispatch(offer, 'BACK')
    assert.equal(currentSlide(returned).id, slide.id)
    assert.equal(returned.beat, 0)
    assert.equal(revealNextText(returned), returned)
    assert.equal(currentSlide(dispatch(returned, 'BACK')).id, 'finale-choices')
  }
})

test('the earlier intermission finishes its text without starting another section', () => {
  let state = stateOn('intermission')
  state = revealNextText(state)
  assert.equal(state.beat, 1)
  state = revealNextText(state)
  assert.equal(state.beat, 2)
  assert.equal(currentSlide(state).id, 'intermission')
  assert.equal(revealNextText(state), state)
})

test('John’s authored giveaway waits for manual Next before and after a pause', () => {
  const john = stateOn('john-prize-winners')
  assert.equal(currentSlide(john).type, 'john-giveaway')
  assert.equal(currentSlide(john).lastBeat, 0)
  assert.equal(currentSlide(john).intro, undefined)
  for (const beat of [0, 1, 2]) {
    const state = { ...john, beat }
    assert.equal(nextAutoRevealBeat(currentSlide(state), beat), null)
    assert.equal(revealNextText(state), state, 'An old intro timer cannot advance the authored giveaway')
  }

  const held = dispatch(john, 'TOGGLE_HOLDING')
  assert.equal(revealNextText(held), held)
  assert.equal(dispatch(held, 'NEXT'), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(currentSlide(resumed).id, 'john-prize-winners')
  assert.equal(resumed.beat, 0)
  assert.equal(revealNextText(resumed), resumed)
  const next = dispatch(resumed, 'NEXT')
  assert.equal(currentSlide(next).id, 'ai-competition-winner')
  assert.equal(next.beat, 0)
  const returned = dispatch(next, 'BACK')
  assert.equal(currentSlide(returned).id, 'john-prize-winners')
  assert.equal(returned.beat, 0)
  assert.equal(revealNextText(returned), returned)
})

test('stale automatic actions cannot apply after manual advancement, navigation, or reset', () => {
  const initial = stateOn('intermission', 0)
  const stale = { ...autoAction(initial), expectedState: initial }
  const advanced = dispatch(initial, 'NEXT')
  assert.equal(drawReducer(advanced, stale), advanced)

  const nextSection = dispatch(dispatch(advanced, 'NEXT'), 'NEXT')
  assert.equal(drawReducer(nextSection, stale), nextSection)
  const reset = dispatch(nextSection, 'RESET')
  assert.equal(drawReducer(reset, stale), reset)
  assert.equal(drawReducer(initial, { ...stale, slideId: 'amazon' }), initial)
})

test('a pre-reset timer cannot advance a later return to the same eligible text beat', () => {
  const initial = stateOn('intermission')
  const stale = { ...autoAction(initial), expectedState: initial }
  const returned = stateOn('intermission', 0, dispatch(initial, 'RESET'))
  assert.deepEqual(returned, initial)
  assert.notEqual(returned, initial)
  assert.equal(drawReducer(returned, stale), returned)

  const current = { ...autoAction(returned), expectedState: returned }
  assert.equal(drawReducer(returned, current).beat, 1)
})

test('holding and winner entry block automatic reveals, then allow eligible text after returning', () => {
  let state = dispatch(stateOn('intermission'), 'TOGGLE_HOLDING')
  assert.equal(revealNextText(state), state)
  state = dispatch(state, 'RESUME')
  assert.equal(revealNextText(state).beat, 1)

  state = dispatch(stateOn('amazon'), 'OPEN_WINNER')
  assert.equal(state.dialog, 'amazon')
  assert.equal(revealNextText(state), state)
  state = dispatch(state, 'CHANGE_INPUT', { value: '01' })
  assert.equal(revealNextText(state), state, 'Typing cannot trigger an automatic winner action')
  state = dispatch(state, 'CLOSE_WINNER')
  assert.equal(revealNextText(state), state, 'Prize entry cancellation does not start an automatic text step')
})

test('an automatic text timer fires once at 1200ms, never before it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let reveals = 0
  const cancel = scheduleAutoTextReveal(() => { reveals += 1 }, fakeVisibility())
  t.after(cancel)

  t.mock.timers.tick(1199)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
  t.mock.timers.tick(5000)
  assert.equal(reveals, 1, 'The timer must not repeat by itself')
})

test('cancelling a text timer prevents old callbacks and gives the next step its full delay', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility()
  let reveals = 0
  const firstCancel = scheduleAutoTextReveal(() => { reveals += 1 }, visibility)
  t.mock.timers.tick(1000)
  firstCancel()
  visibility.setHidden(true)
  visibility.setHidden(false)
  t.mock.timers.tick(3000)
  assert.equal(reveals, 0, 'Cleanup must remove both the timeout and visibility listener')

  const secondCancel = scheduleAutoTextReveal(() => { reveals += 1 }, visibility)
  t.after(secondCancel)
  t.mock.timers.tick(1199)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
})

test('hiding the tab cancels the current countdown and showing it starts a fresh 1200ms', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility()
  let reveals = 0
  const cancel = scheduleAutoTextReveal(() => { reveals += 1 }, visibility)
  t.after(cancel)

  t.mock.timers.tick(1100)
  visibility.setHidden(true)
  t.mock.timers.tick(5000)
  assert.equal(reveals, 0, 'Hidden tabs must not advance presentation text')
  visibility.setHidden(false)
  t.mock.timers.tick(1199)
  assert.equal(reveals, 0, 'Returning to the tab gives the presenter a fresh reading interval')
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
})

test('a timer created in an already hidden tab waits for visibility before counting down', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const visibility = fakeVisibility(true)
  let reveals = 0
  const cancel = scheduleAutoTextReveal(() => { reveals += 1 }, visibility)
  t.after(cancel)

  t.mock.timers.tick(5000)
  assert.equal(reveals, 0)
  visibility.setHidden(false)
  t.mock.timers.tick(1199)
  assert.equal(reveals, 0)
  t.mock.timers.tick(1)
  assert.equal(reveals, 1)
})
