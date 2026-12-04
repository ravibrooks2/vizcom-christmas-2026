import test from 'node:test'
import assert from 'node:assert/strict'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { createDecisionTransitionDispatcher } from '../src/features/finale/hooks/decisionSlideTransition.js'
import { currentSlide, openEntry, announceEntry } from './helpers/flowFixtures.js'

function fixture() {
  let state = announceEntry(openEntry(createDrawState(), 'amazon', '42'))
  const actions = []
  const transitions = []
  let commits = 0
  const controller = createDecisionTransitionDispatcher({
    getContext: () => ({ state, slide: currentSlide(state) }),
    dispatch: (action) => {
      actions.push(action)
      state = drawReducer(state, action)
    },
    commit: (update) => { commits += 1; update() },
    startTransition: (update) => {
      let finish
      const finished = new Promise((resolve) => { finish = resolve })
      const transition = { update, finish, skips: 0, finished,
        skipTransition() { this.skips += 1 } }
      transitions.push(transition)
      return transition
    },
  })
  return { controller, actions, transitions, state: () => state, commits: () => commits,
    tick: (elapsedMs) => ({ type: 'TICK_DECISION_TIMER', elapsedMs, expectedTimer: state.decisionRounds.amazon.token }) }
}

test('repeated Next before the native update coalesces into one matching decision navigation', () => {
  const view = fixture()
  const token = view.state().decisionRounds.amazon.token
  view.controller.dispatch({ type: 'NEXT' })
  view.controller.dispatch({ type: 'NEXT' })
  view.controller.dispatch({ type: 'NEXT', hasPhotos: true })
  assert.equal(view.transitions.length, 1)
  assert.equal(currentSlide(view.state()).id, 'amazon', 'The native callback owns the visual state change')
  assert.equal(view.actions.length, 0)
  view.transitions[0].update()
  view.transitions[0].update()
  assert.equal(currentSlide(view.state()).id, 'decision-amazon')
  assert.deepEqual(view.actions.map(({ type }) => type), ['NEXT'])
  assert.equal(view.state().decisionRounds.amazon.remainingMs, 30000)
  assert.equal(view.state().decisionRounds.amazon.token, token)
  assert.equal(view.commits(), 1)
  view.transitions[0].finish()
})

test('timer ticks during a pending manual handoff retain all elapsed time in the committed decision', () => {
  const view = fixture()
  const token = view.state().decisionRounds.amazon.token
  view.controller.dispatch({ type: 'NEXT' })
  view.controller.dispatch(view.tick(250))
  view.controller.dispatch(view.tick(1250))
  assert.equal(view.actions.length, 0)
  assert.equal(view.state().decisionRounds.amazon.remainingMs, 30000)
  view.transitions[0].update()
  assert.equal(currentSlide(view.state()).id, 'decision-amazon')
  assert.deepEqual(view.actions.map(({ type }) => type), ['NEXT', 'TICK_DECISION_TIMER', 'TICK_DECISION_TIMER'])
  assert.equal(view.state().decisionRounds.amazon.remainingMs, 28500)
  assert.equal(view.state().decisionRounds.amazon.token, token)
  assert.equal(view.state().decisionRounds.amazon.running, true)
  assert.equal(view.commits(), 1)
  view.transitions[0].finish()
})

test('manual and automatic advances share one transition when either arrives first', () => {
  for (const automaticFirst of [false, true]) {
    const view = fixture()
    const automatic = view.tick(7000)
    view.controller.dispatch(automaticFirst ? automatic : { type: 'NEXT' })
    view.controller.dispatch(automaticFirst ? { type: 'NEXT' } : automatic)
    view.controller.dispatch(view.tick(250))
    assert.equal(view.transitions.length, 1)
    view.transitions[0].update()
    assert.equal(currentSlide(view.state()).id, 'decision-amazon')
    assert.equal(view.state().decisionRounds.amazon.remainingMs, 22750)
    assert.equal(view.actions.filter(({ type }) => type === 'NEXT').length, automaticFirst ? 0 : 1)
    assert.equal(view.transitions.length, 1)
    view.transitions[0].finish()
  }
})

test('expiry queued during a manual handoff still forfeits the prize and opens its redraw once', () => {
  const view = fixture()
  view.controller.dispatch({ type: 'NEXT' })
  view.controller.dispatch(view.tick(30000))
  view.controller.dispatch(view.tick(250))
  view.transitions[0].update()
  assert.equal(currentSlide(view.state()).id, 'redraw-amazon')
  assert.deepEqual(view.state().finale.decisions.amazon, { number: '42', choice: 'forfeit' })
  assert.equal(view.state().finale.replacements.amazon, undefined)
  assert.equal(view.transitions.length, 1)
  view.transitions[0].finish()
})

test('Back and Reset cancel a pending transition and invalidate its delayed callback', () => {
  for (const type of ['BACK', 'RESET']) {
    const view = fixture()
    view.controller.dispatch({ type: 'NEXT' })
    view.controller.dispatch(view.tick(500))
    view.controller.dispatch({ type })
    const afterCancel = view.state()
    assert.equal(view.transitions[0].skips, 1)
    assert.deepEqual(view.actions.map(({ type }) => type), ['TICK_DECISION_TIMER', type])
    assert.equal(view.actions[0].elapsedMs, 500, 'Elapsed time is not discarded when the animation is cancelled')
    assert.notEqual(currentSlide(afterCancel).id, 'decision-amazon')
    view.transitions[0].update()
    assert.equal(view.state(), afterCancel)
    assert.equal(view.actions.length, 2)
    view.transitions[0].finish()
  }
})

test('unmount cancellation drops queued updates without committing during lifecycle cleanup', () => {
  const view = fixture()
  const original = view.state()
  view.controller.dispatch({ type: 'NEXT' })
  view.controller.dispatch(view.tick(250))
  view.controller.cancel({ flushTicks: false })
  view.transitions[0].update()
  assert.equal(view.state(), original)
  assert.equal(view.actions.length, 0)
  assert.equal(view.commits(), 0)
  assert.equal(view.transitions[0].skips, 1)
  view.transitions[0].finish()
})
