import test from 'node:test'
import assert from 'node:assert/strict'
import { scheduleDecisionTimer } from '../src/features/finale/hooks/useDecisionTimer.js'

function clock(hidden = false) {
  const visibility = new EventTarget()
  visibility.hidden = hidden
  let currentTime = 1000
  let nextHandle = 0
  const pending = new Map()
  const elapsed = []
  const options = {
    visibility,
    now: () => currentTime,
    onElapsed: (duration) => elapsed.push(duration),
    schedule: (callback, delay) => {
      assert.equal(delay, 250)
      const handle = ++nextHandle
      pending.set(handle, callback)
      return handle
    },
    cancel: (handle) => pending.delete(handle),
  }
  return {
    options, elapsed, pending,
    advance: (duration) => { currentTime += duration },
    run: () => {
      assert.equal(pending.size, 1, 'A running timer has exactly one scheduled callback')
      const [handle, callback] = pending.entries().next().value
      pending.delete(handle)
      callback()
    },
    setHidden: (value) => {
      visibility.hidden = value
      visibility.dispatchEvent(new Event('visibilitychange'))
    },
  }
}

test('decision countdown measures elapsed monotonic time even when callbacks run late', (t) => {
  const fixture = clock()
  t.after(scheduleDecisionTimer(fixture.options))
  fixture.advance(1375)
  fixture.run()
  fixture.advance(350)
  fixture.run()
  assert.deepEqual(fixture.elapsed, [1375, 350], 'The timer must not assume each callback represents only 250ms')
  assert.equal(fixture.pending.size, 1)
})

test('a timer opened in a hidden tab waits and excludes the entire hidden interval after resuming', (t) => {
  const fixture = clock(true)
  t.after(scheduleDecisionTimer(fixture.options))
  fixture.advance(60000)
  assert.equal(fixture.pending.size, 0)
  fixture.setHidden(false)
  fixture.advance(250)
  fixture.run()
  assert.deepEqual(fixture.elapsed, [250])
  fixture.setHidden(true)
  assert.equal(fixture.pending.size, 0)
  fixture.advance(120000)
  fixture.setHidden(false)
  fixture.advance(725)
  fixture.run()
  assert.deepEqual(fixture.elapsed, [250, 725])
})

test('disposal cancels pending work and invalidates queued callbacks and visibility restarts', () => {
  const fixture = clock()
  const dispose = scheduleDecisionTimer(fixture.options)
  const queued = fixture.pending.values().next().value
  dispose()
  assert.equal(fixture.pending.size, 0)
  fixture.advance(30000)
  queued()
  fixture.setHidden(true)
  fixture.setHidden(false)
  assert.deepEqual(fixture.elapsed, [])
  assert.equal(fixture.pending.size, 0)
  dispose()
})

test('a callback that stops its timer cannot schedule another tick', () => {
  const fixture = clock()
  let dispose
  fixture.options.onElapsed = (duration) => {
    fixture.elapsed.push(duration)
    dispose()
  }
  dispose = scheduleDecisionTimer(fixture.options)
  fixture.advance(30000)
  fixture.run()
  assert.deepEqual(fixture.elapsed, [30000])
  assert.equal(fixture.pending.size, 0)
})
