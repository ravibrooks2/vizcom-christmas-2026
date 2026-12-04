import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'
import { createDrawSession, drawSessionReducer } from '../src/features/draw/model/drawSession.js'
import { INTERMISSION_DURATION_MS, intermissionRemainingMs, formatIntermissionCountdown } from '../src/features/draw/model/intermissionCountdown.js'
import { scheduleIntermissionCountdown } from '../src/features/draw/hooks/useIntermissionCountdown.js'

const dispatch = (state, type, payload = {}) => drawReducer(state, { type, ...payload })
const onBreak = (state = createDrawState(), beat = 0) => ({ ...state,
  slideIndex: slides.findIndex(({ id }) => id === 'intermission'), beat })
const start = (state, nowMs = 1000) => dispatch(state, 'START_INTERMISSION_COUNTDOWN', { nowMs })

function clock(hidden = false) {
  const visibility = new EventTarget()
  visibility.hidden = hidden
  let currentTime = 1000
  let nextHandle = 0
  const pending = new Map()
  const remaining = []
  return {
    remaining, pending,
    options: {
      endsAt: currentTime + INTERMISSION_DURATION_MS,
      visibility,
      now: () => currentTime,
      onRemaining: (value) => remaining.push(value),
      schedule: (callback, delay) => {
        assert.equal(delay, 250)
        const handle = ++nextHandle
        pending.set(handle, callback)
        return handle
      },
      cancel: (handle) => pending.delete(handle),
    },
    advance: (duration) => { currentTime += duration },
    run() {
      assert.equal(pending.size, 1)
      const [handle, callback] = pending.entries().next().value
      pending.delete(handle)
      callback()
    },
    setHidden(value) {
      visibility.hidden = value
      visibility.dispatchEvent(new Event('visibilitychange'))
    },
  }
}

test('the break starts one twenty-minute deadline on arrival, including its first reveal', () => {
  assert.equal(INTERMISSION_DURATION_MS, 1200000)
  assert.equal(createDrawState().intermissionEndsAt, null)
  const state = onBreak()
  const started = start(state)
  assert.equal(started.intermissionEndsAt, 1201000)
  assert.equal(started.beat, 0)
  assert.equal(started.slideIndex, state.slideIndex)
  assert.equal(started.winners, state.winners)
  assert.equal(started.finale, state.finale)
  assert.equal(start(started, 99999), started, 'A later effect or reveal cannot restart the break')
  const held = dispatch(state, 'TOGGLE_HOLDING')
  assert.equal(start(held).intermissionEndsAt, 1201000, 'Manual holding still starts the actual break')
})

test('other slides and invalid clocks cannot start a break countdown', () => {
  const initial = createDrawState()
  assert.equal(start(initial), initial)
  const state = onBreak()
  for (const nowMs of [undefined, null, NaN, Infinity, -Infinity, -1, '1000']) {
    assert.equal(dispatch(state, 'START_INTERMISSION_COUNTDOWN', { nowMs }), state)
  }
  assert.equal(start(state, 0).intermissionEndsAt, INTERMISSION_DURATION_MS)
})

test('holding, leaving and returning preserve the same deadline instead of resetting twenty minutes', () => {
  const started = start(onBreak(createDrawState(), 2))
  const held = dispatch(started, 'TOGGLE_HOLDING')
  assert.equal(held.intermissionEndsAt, started.intermissionEndsAt)
  const advancedWhileHeld = dispatch(held, 'NEXT')
  assert.equal(slides[advancedWhileHeld.slideIndex].id, 'special-thanks')
  assert.equal(advancedWhileHeld.holdingMode, null)
  assert.equal(advancedWhileHeld.intermissionEndsAt, started.intermissionEndsAt)
  const resumed = dispatch(held, 'RESUME')
  const next = dispatch(resumed, 'NEXT')
  assert.equal(slides[next.slideIndex].id, 'special-thanks')
  const back = dispatch(next, 'BACK')
  assert.equal(slides[back.slideIndex].id, 'intermission')
  assert.equal(back.intermissionEndsAt, started.intermissionEndsAt)
  assert.equal(start(back, 301000), back)
  assert.equal(formatIntermissionCountdown(intermissionRemainingMs(back.intermissionEndsAt, 301000)), '15:00')
})

test('reset, reload and a fresh preview clear the timer while leaving saved results and live clocks isolated', () => {
  const started = start(onBreak())
  assert.equal(dispatch(started, 'RESET').intermissionEndsAt, null)
  assert.equal(createDrawState(JSON.parse(JSON.stringify(started))).intermissionEndsAt, null)
  const session = { ...createDrawSession(), live: started }
  const preview = drawSessionReducer(session, { type: 'START_PREVIEW', winners: {} })
  assert.equal(preview.preview.intermissionEndsAt, null)
  assert.equal(preview.live, started)
  const restored = drawSessionReducer(preview, { type: 'STOP_PREVIEW' })
  assert.equal(restored.live.intermissionEndsAt, 1201000)
  assert.equal(start(onBreak(dispatch(started, 'RESET')), 5000).intermissionEndsAt, 1205000)
})

test('formatting starts at 20:00, rounds up partial seconds and never displays a negative time', () => {
  for (const [remaining, expected] of [[1200000, '20:00'], [1199999, '20:00'], [1199000, '19:59'],
    [60001, '01:01'], [60000, '01:00'], [1, '00:01'], [0, '00:00'], [-1000, '00:00']]) {
    assert.equal(formatIntermissionCountdown(remaining), expected)
  }
  assert.equal(intermissionRemainingMs(null, 1000), 1200000)
  assert.equal(intermissionRemainingMs(1201000, -5000), 1200000)
  assert.equal(intermissionRemainingMs(1201000, 9999999), 0)
})

test('late callbacks catch up to elapsed wall time and repaint only when the displayed second changes', (t) => {
  const fixture = clock()
  t.after(scheduleIntermissionCountdown(fixture.options))
  assert.deepEqual(fixture.remaining, [1200000])
  fixture.advance(250)
  fixture.run()
  assert.deepEqual(fixture.remaining, [1200000])
  fixture.advance(2500)
  fixture.run()
  assert.deepEqual(fixture.remaining, [1200000, 1197250])
  assert.equal(formatIntermissionCountdown(fixture.remaining.at(-1)), '19:58')
  assert.equal(fixture.pending.size, 1)
})

test('hidden tabs suspend repaint work without pausing the real break time', (t) => {
  const fixture = clock(true)
  t.after(scheduleIntermissionCountdown(fixture.options))
  assert.equal(fixture.pending.size, 0)
  fixture.advance(120000)
  fixture.setHidden(false)
  assert.equal(fixture.remaining.at(-1), 1080000)
  assert.equal(fixture.pending.size, 1)
  fixture.setHidden(true)
  assert.equal(fixture.pending.size, 0)
  fixture.advance(300000)
  fixture.setHidden(false)
  assert.equal(fixture.remaining.at(-1), 780000)
  assert.equal(formatIntermissionCountdown(fixture.remaining.at(-1)), '13:00')
})

test('expiry stays at 00:00 without more ticks or advancing the presentation', () => {
  const fixture = clock()
  const started = start(onBreak())
  const stop = scheduleIntermissionCountdown(fixture.options)
  fixture.advance(1200001)
  fixture.run()
  assert.equal(fixture.remaining.at(-1), 0)
  assert.equal(fixture.pending.size, 0)
  fixture.advance(60000)
  fixture.setHidden(true)
  fixture.setHidden(false)
  assert.equal(fixture.remaining.at(-1), 0)
  assert.equal(fixture.pending.size, 0)
  assert.equal(slides[started.slideIndex].id, 'intermission')
  assert.equal(started.intermissionEndsAt, 1201000)
  stop()
})

test('disposal invalidates pending callbacks and removes visibility restarts', () => {
  const fixture = clock()
  const stop = scheduleIntermissionCountdown(fixture.options)
  const queued = fixture.pending.values().next().value
  stop()
  assert.equal(fixture.pending.size, 0)
  fixture.advance(9000)
  queued()
  fixture.setHidden(true)
  fixture.setHidden(false)
  assert.deepEqual(fixture.remaining, [1200000])
  assert.equal(fixture.pending.size, 0)
  stop()
})
