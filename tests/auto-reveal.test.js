import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { prizes } from '../src/data/prizes.js'
import { AUTO_REVEAL_DELAY_MS, autoRevealSource, nextAutoRevealBeat } from '../src/features/draw/model/autoReveal.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { scheduleAutoTextReveal } from '../src/features/draw/hooks/useAutoTextReveal.js'
import { lockedDraw } from './helpers/flowFixtures.js'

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
  assert.equal(sourceAt('christmas-celebration', 0), null)
  assert.equal(sourceAt('rocky-video', 0), null)
  assert.equal(sourceAt('russell-video', 0), null)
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
  for (const id of ['first-ai-dj', 'first-ai-john', 'first-ai-kim', 'first-ai-matt', 'fast-seven-title', 'mystery-grand-prize', 'lets-begin', 'prize-gallery', 'john-prize-winners', 'ai-competition-winner', 'decision-amazon', 'finale-choices', 'finale-results']) assert.equal(sourceAt(id, 0), null)
})

test('Fast 7 gallery reveals exactly one additional prize per Next and never advances itself', () => {
  let state = stateOn('prize-gallery', 0, { winners: { amazon: '01' } })
  const saved = JSON.stringify({ winners: state.winners, finale: state.finale })
  assert.equal(currentSlide(state).lastBeat, prizes.length - 1)
  for (let beat = 0; beat < prizes.length; beat += 1) {
    assert.equal(currentSlide(state).id, 'prize-gallery')
    assert.equal(state.beat, beat)
    assert.equal(nextAutoRevealBeat(currentSlide(state), beat), null)
    assert.equal(revealNextText(state), state, 'Each prize waits for presenter input')
    const held = dispatch(state, 'TOGGLE_HOLDING')
    assert.equal(dispatch(held, 'NEXT'), held, 'Holding cannot reveal another prize')
    assert.equal(revealNextText(held), held)
    state = dispatch(held, 'RESUME')
    assert.equal(state.beat, beat)
    assert.equal(JSON.stringify({ winners: state.winners, finale: state.finale }), saved)
    state = dispatch(state, 'NEXT')
  }
  assert.equal(currentSlide(state).id, 'mystery-grand-prize', 'Next leaves only after all seven introductions')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'prize-gallery')
  for (let beat = prizes.length - 1; beat >= 0; beat -= 1) {
    assert.equal(state.beat, beat, 'Back removes one prize reveal at a time')
    assert.equal(revealNextText(state), state)
    state = dispatch(state, 'BACK')
  }
  assert.equal(currentSlide(state).id, 'fast-seven-title')
  assert.equal(JSON.stringify({ winners: state.winners, finale: state.finale }), saved)
})

test('John’s looping prize presentation stays on one slide until manual navigation', () => {
  const index = slides.findIndex(({ id }) => id === 'john-prize-winners')
  assert.equal(slides[index - 1].id, 'russell-video')
  assert.equal(slides[index + 1].id, 'ai-competition-winner')
  assert.equal(slides.some(({ id }) => id === 'john-prizes-intro'), false)
  let state = stateOn('john-prize-winners')
  assert.equal(currentSlide(state).lastBeat, 0)
  assert.equal(nextAutoRevealBeat(currentSlide(state), 0), null)
  for (let loop = 0; loop < 12; loop += 1) {
    assert.equal(revealNextText(state), state, 'Repeated animation cycles cannot advance John’s presentation')
  }
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'ai-competition-winner')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'john-prize-winners')
  assert.equal(state.beat, 0)
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'russell-video')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'special-thanks')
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

test('stale opening timers cannot advance after manual input or a return to the celebration', () => {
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
    assert.equal(currentSlide(state).id, 'christmas-celebration')
    assert.equal(state.beat, 0)
    assert.notEqual(state, initial)
    assert.equal(autoRevealSource(currentSlide(state), state.beat), null)
    assert.equal(drawReducer(state, completion), state, `${reason} must ignore stale opening timers`)

    const currentCompletion = { ...autoAction(state), expectedState: state }
    assert.equal(drawReducer(state, currentCompletion), state, 'Even a current timer cannot advance the complete opening')
  }
})

test('celebration, AI showcases, Rocky, welcome and game rules each take one manual step and ignore stale timers', () => {
  assert.equal(AUTO_REVEAL_DELAY_MS, 1200)
  let state = createDrawState()
  assert.equal(currentSlide(state).id, 'christmas-celebration')
  assert.equal(state.beat, 0)
  assert.equal(currentSlide(state).intro, undefined, 'The opening has no Get Ready text or teaser')
  assert.equal(revealNextText(state), state, 'The celebration waits for the presenter')
  const celebrationCompletion = { ...autoAction(state), expectedState: state }
  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'NEXT'), held)
  assert.equal(dispatch(held, 'BACK'), held)
  state = dispatch(held, 'RESUME')
  for (const id of ['first-ai-dj', 'first-ai-john', 'first-ai-kim', 'first-ai-matt']) {
    state = dispatch(state, 'NEXT')
    assert.equal(currentSlide(state).id, id)
    assert.equal(state.beat, 0)
    assert.equal(revealNextText(state), state, 'Each artwork waits for the presenter')
    assert.equal(drawReducer(state, celebrationCompletion), state, 'An earlier timer cannot skip artwork')
    const currentTimer = { ...autoAction(state), expectedState: state }
    assert.equal(drawReducer(state, currentTimer), state, 'Artwork has no automatic advance')
  }
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'rocky-video', 'Rocky follows all four artwork slides')
  assert.equal(state.beat, 0)
  assert.equal(drawReducer(state, celebrationCompletion), state)
  assert.equal(revealNextText(state), state, 'Rocky waits for presenter navigation')
  state = dispatch(state, 'NEXT')
  assert.equal(currentSlide(state).id, 'title', 'Next after Rocky opens the existing welcome artwork')
  assert.equal(state.beat, 0)
  assert.equal(drawReducer(state, celebrationCompletion), state)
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
  assert.equal(revealNextText(state), state, 'Back must not schedule another welcome reveal')
  state = dispatch(state, 'BACK')
  assert.equal(currentSlide(state).id, 'rocky-video', 'Back from welcome returns to Rocky')
  assert.equal(state.beat, 0)
  assert.equal(revealNextText(state), state)
  for (const id of ['first-ai-matt', 'first-ai-kim', 'first-ai-john', 'first-ai-dj', 'christmas-celebration']) {
    state = dispatch(state, 'BACK')
    assert.equal(currentSlide(state).id, id, 'Back visits each artwork before returning to the first slide')
    assert.equal(state.beat, 0)
    assert.equal(revealNextText(state), state)
  }
  assert.equal(currentSlide(dispatch(state, 'NEXT')).id, 'first-ai-dj')
})

test('Rocky is a local manual video slide and holding preserves its position and saved awards', () => {
  const state = stateOn('rocky-video', 0, { winners: { amazon: '21' } })
  const slide = currentSlide(state)
  assert.equal(slide.type, 'video')
  assert.equal(slide.video, 'video/rocky-greg.mp4')
  assert.equal(slide.tribute, undefined)
  assert.equal(slide.lastBeat, 0)
  assert.equal(slides[state.slideIndex - 1].id, 'first-ai-matt')
  assert.equal(slides[state.slideIndex + 1].id, 'title')
  assert.equal(revealNextText(state), state)
  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'NEXT'), held)
  const resumed = dispatch(held, 'RESUME')
  assert.equal(currentSlide(resumed).id, 'rocky-video')
  for (const candidate of [held, resumed, dispatch(resumed, 'NEXT'), dispatch(resumed, 'BACK')]) {
    assert.equal(candidate.winners, state.winners)
    assert.equal(candidate.finale, state.finale)
  }
})

test('Russell plays locally after the thank-you teaser, uses its native picture, and waits for manual Next', () => {
  const intermission = stateOn('intermission', 1, { winners: { amazon: '21' } })
  const stale = { ...autoAction(intermission), expectedState: intermission }
  const before = dispatch(dispatch(intermission, 'NEXT'), 'NEXT')
  assert.equal(currentSlide(before).id, 'special-thanks')
  const state = dispatch(before, 'NEXT')
  const slide = currentSlide(state)
  assert.equal(slide.id, 'russell-video')
  assert.equal(slide.type, 'video')
  assert.equal(slide.video, 'video/russell-coight-selwyn.mp4')
  assert.deepEqual(slide.heading, ['Selwyn Scott'])
  assert.equal(slide.tribute, 'selwyn')
  assert.deepEqual([slide.videoWidth, slide.videoHeight, slide.videoScale], [1920, 1080, 1])
  assert.equal(slide.videoCrop, undefined)
  assert.equal(slide.lastBeat, 0)
  assert.equal(revealNextText(state), state)
  assert.equal(drawReducer(state, stale), state, 'An old breather callback cannot skip the film')
  const completion = { ...autoAction(state), expectedState: state }
  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(dispatch(held, 'NEXT'), held)
  assert.equal(dispatch(held, 'BACK'), held)
  assert.equal(drawReducer(held, completion), held)
  for (const type of ['RESUME', 'TOGGLE_HOLDING']) {
    const resumed = dispatch(held, type)
    assert.equal(currentSlide(resumed).id, 'russell-video')
    assert.equal(resumed.beat, 0)
    assert.equal(resumed.holdingMode, null)
    assert.equal(drawReducer(resumed, completion), resumed, 'Resume cannot revive a stale film callback')
    const john = dispatch(resumed, 'NEXT')
    assert.equal(currentSlide(john).id, 'john-prize-winners')
    const returned = dispatch(john, 'BACK')
    assert.equal(currentSlide(returned).id, 'russell-video')
    assert.equal(drawReducer(returned, completion), returned)
    const teaser = dispatch(returned, 'BACK')
    assert.equal(currentSlide(teaser).id, 'special-thanks')
    for (const candidate of [resumed, john, returned, teaser]) {
      assert.equal(candidate.winners, before.winners)
      assert.equal(candidate.finale, before.finale)
    }
  }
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

test('the combined Grand Prize draw waits for manual number entry while text timers remain inert', () => {
  const state = { ...lockedDraw(), slideIndex: slides.findIndex(({ id }) => id === 'finale-grand'), beat: 2 }
  assert.equal(revealNextText(state), state, 'A text timer cannot open the number selector')
  const drawing = dispatch(state, 'NEXT')
  assert.equal(drawing.beat, 2)
  assert.equal(currentSlide(drawing).id, 'finale-grand')
  assert.ok(drawing.winnerEntryPending)
  assert.equal(revealNextText(drawing), drawing)
  const cancelled = dispatch(drawing, 'BACK')
  assert.equal(currentSlide(cancelled).id, 'finale-grand')
  assert.equal(cancelled.beat, 2)
  assert.equal(revealNextText(cancelled), cancelled, 'Cancelling the selector cannot restart an automatic reveal')
  assert.equal(currentSlide(dispatch(cancelled, 'BACK')).id, 'finale-choices')

  for (const id of ['finale-choices', 'finale-results']) {
    const interactive = stateOn(id)
    assert.equal(revealNextText(interactive), interactive)
    assert.equal(nextAutoRevealBeat(currentSlide(interactive), 0), null)
  }
})

test('contender confirmation leads directly to the combined Grand Prize draw without a repeated offer', () => {
  const contenders = slides.findIndex(({ id }) => id === 'finale-choices')
  assert.equal(slides[contenders + 1].id, 'finale-grand')
  assert.equal(slides[contenders + 2].id, 'finale-results')
  assert.equal(slides.some(({ id }) => id === 'finale-offer'), false)
  assert.equal(slides.some(({ id, type }) => id === 'this-is-the-big-one' || type === 'finale-anticipation'), false)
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
