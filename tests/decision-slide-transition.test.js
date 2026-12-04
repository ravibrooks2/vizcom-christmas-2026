import test from 'node:test'
import assert from 'node:assert/strict'
import { createDrawState } from '../src/features/draw/model/drawState.js'
import { shouldTransitionToDecision, startDecisionSlideTransition } from '../src/features/finale/hooks/decisionSlideTransition.js'
import { dispatch, currentSlide, openEntry, announceEntry, pendingRoundCases } from './helpers/flowFixtures.js'

const originalWinner = () => announceEntry(openEntry(createDrawState(), 'amazon', '42'))
const tick = (state, elapsedMs) => dispatch(state, 'TICK_DECISION_TIMER', {
  elapsedMs, expectedTimer: state.decisionRounds.amazon?.token,
})
const eligible = (state, elapsedMs = 7000, expectedTimer = state.decisionRounds.amazon?.token) =>
  shouldTransitionToDecision({ state, slide: currentSlide(state), elapsedMs, expectedTimer })

function deferred() {
  let resolve
  let reject
  const promise = new Promise((accept, decline) => { resolve = accept; reject = decline })
  return { promise, resolve, reject }
}

function browserDocument() {
  const classes = new Set()
  const finished = deferred()
  const ready = deferred()
  const transition = { finished: finished.promise, ready: ready.promise }
  let callback
  let nativeCalls = 0
  const document = {
    hidden: false,
    documentElement: { classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    } },
    startViewTransition: (update) => {
      nativeCalls += 1
      callback = update
      return transition
    },
  }
  return { document, classes, finished, ready, transition,
    runUpdate: () => callback(), nativeCalls: () => nativeCalls }
}

const settle = () => new Promise((resolve) => setImmediate(resolve))

test('only a timer tick crossing the original winner display boundary requests a slide transition', () => {
  const original = originalWinner()
  assert.equal(eligible(original, 6999), false)
  assert.equal(eligible(original, 7000), true)
  assert.equal(eligible(original, 8500), true)
  for (const elapsedMs of [0, -1, NaN, Infinity, '7000']) assert.equal(eligible(original, elapsedMs), false)
  const partlyElapsed = tick(original, 1000)
  assert.equal(eligible(partlyElapsed, 5999), false)
  assert.equal(eligible(partlyElapsed, 6000), true)
  assert.equal(eligible(original, 30000), false, 'Total expiry goes straight to the redraw')
  assert.equal(eligible(original, 30001), false)
})

test('held, editing, stale and stopped winner timers cannot start a slide transition', () => {
  const original = originalWinner()
  const token = original.decisionRounds.amazon.token
  assert.equal(eligible(original, 7000, null), false)
  assert.equal(eligible(original, 7000, { ...token }), false)
  for (const patch of [
    { holdingMode: 'placeholders' },
    { dialog: 'amazon' },
    { winnerEntryPending: { slideId: 'amazon' } },
    { winnerDockPending: { slideId: 'amazon' } },
    { winnerReveal: { slideId: 'amazon', number: '42' } },
    { beat: 2 },
    { winners: { amazon: '43' } },
    { finale: { ...original.finale, locked: true } },
    { finale: { ...original.finale, decisions: { amazon: { number: '42', choice: 'keep' } } } },
    { decisionRounds: { amazon: { ...original.decisionRounds.amazon, running: false } } },
  ]) assert.equal(eligible({ ...original, ...patch }, 7000, token), false)
})

test('decision screens and redraw or Grand Prize celebrations do not request the automatic transition', () => {
  assert.equal(eligible(tick(originalWinner(), 7000), 7000), false)
  for (const { state, id, number } of pendingRoundCases().filter(({ id }) => id !== 'amazon')) {
    const awarded = announceEntry(openEntry(state, id, number))
    assert.equal(eligible(awarded, 7000), false)
  }
})

test('manual Next before the automatic boundary uses the same transition without resetting the clock', () => {
  for (const elapsedMs of [0, 1000, 6999]) {
    const original = originalWinner()
    const state = elapsedMs ? tick(original, elapsedMs) : original
    const round = state.decisionRounds.amazon
    assert.equal(shouldTransitionToDecision({ state, slide: currentSlide(state), action: { type: 'NEXT' } }), true)
    const decision = dispatch(state, 'NEXT')
    assert.equal(currentSlide(decision).id, 'decision-amazon')
    assert.equal(decision.decisionRounds.amazon.remainingMs, round.remainingMs)
    assert.equal(decision.decisionRounds.amazon.token, round.token)
    assert.equal(decision.decisionRounds.amazon.number, '42')
    assert.equal(decision.decisionRounds.amazon.running, true)
  }
})

test('manual transition requests are limited to unblocked pending original portraits and Next', () => {
  const original = originalWinner()
  const manualEligible = (state, action = { type: 'NEXT' }) =>
    shouldTransitionToDecision({ state, slide: currentSlide(state), action })
  for (const type of ['BACK', 'HOME', 'END', 'OPEN_WINNER', 'COMMIT_DECISION', 'TICK_DECISION_TIMER']) {
    assert.equal(manualEligible(original, { type }), false, `${type} must not start the manual transition`)
  }
  for (const patch of [
    { holdingMode: 'placeholders' },
    { dialog: 'amazon' },
    { winnerEntryPending: { slideId: 'amazon' } },
    { winnerDockPending: { slideId: 'amazon' } },
    { winnerReveal: { slideId: 'amazon', number: '42' } },
    { beat: 2 },
    { winners: { amazon: '43' } },
    { finale: { ...original.finale, locked: true } },
    { finale: { ...original.finale, decisions: { amazon: { number: '42', choice: 'keep' } } } },
    { decisionRounds: { amazon: { ...original.decisionRounds.amazon, running: false } } },
  ]) assert.equal(manualEligible({ ...original, ...patch }), false)
  assert.equal(manualEligible(dispatch(original, 'NEXT')), false, 'The decision page cannot repeat the handoff')
  for (const { state, id, number } of pendingRoundCases().filter(({ id }) => id !== 'amazon')) {
    assert.equal(manualEligible(announceEntry(openEntry(state, id, number))), false,
      `${id} has no original contestant decision handoff`)
  }
})

test('a native slide transition updates once in its callback and clears its class when finished', async () => {
  const fixture = browserDocument()
  let updates = 0
  const result = startDecisionSlideTransition(() => { updates += 1 }, {
    document: fixture.document, reduceMotion: false,
  })
  assert.equal(result, fixture.transition)
  assert.equal(fixture.nativeCalls(), 1)
  assert.equal(fixture.classes.has('decision-slide-transition'), true)
  assert.equal(updates, 0)
  await fixture.runUpdate()
  assert.equal(updates, 1)
  fixture.ready.resolve()
  fixture.finished.resolve()
  await settle()
  assert.equal(fixture.classes.has('decision-slide-transition'), false)
})

test('a rejected native completion still clears the slide transition class', async () => {
  const fixture = browserDocument()
  let updates = 0
  startDecisionSlideTransition(() => { updates += 1 }, { document: fixture.document, reduceMotion: false })
  await fixture.runUpdate()
  fixture.ready.resolve()
  fixture.finished.reject(new Error('Transition interrupted'))
  await settle()
  assert.equal(updates, 1)
  assert.equal(fixture.classes.has('decision-slide-transition'), false)
})

test('a rejected ready promise is handled without losing the update or cleanup', async () => {
  const fixture = browserDocument()
  let updates = 0
  startDecisionSlideTransition(() => { updates += 1 }, { document: fixture.document, reduceMotion: false })
  await fixture.runUpdate()
  fixture.ready.reject(new Error('Snapshot skipped'))
  await settle()
  assert.equal(updates, 1)
  fixture.finished.resolve()
  await settle()
  assert.equal(fixture.classes.has('decision-slide-transition'), false)
})

test('unsupported, hidden and reduced-motion browsers update normally without starting a transition', () => {
  for (const mode of ['unsupported', 'hidden', 'reduceMotion']) {
    const fixture = browserDocument()
    if (mode === 'unsupported') delete fixture.document.startViewTransition
    if (mode === 'hidden') fixture.document.hidden = true
    let updates = 0
    const result = startDecisionSlideTransition(() => { updates += 1 }, {
      document: fixture.document, reduceMotion: mode === 'reduceMotion',
    })
    assert.equal(result, null)
    assert.equal(updates, 1)
    assert.equal(fixture.nativeCalls(), 0)
    assert.equal(fixture.classes.has('decision-slide-transition'), false)
  }
})

test('a throwing native transition falls back once even if it already invoked the update', () => {
  for (const callbackBeforeThrow of [false, true]) {
    const fixture = browserDocument()
    fixture.document.startViewTransition = (update) => {
      if (callbackBeforeThrow) update()
      throw new Error('Native transition unavailable')
    }
    let updates = 0
    const result = startDecisionSlideTransition(() => { updates += 1 }, {
      document: fixture.document, reduceMotion: false,
    })
    assert.equal(result, null)
    assert.equal(updates, 1)
    assert.equal(fixture.classes.has('decision-slide-transition'), false)
  }
})
