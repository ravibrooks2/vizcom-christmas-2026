import test from 'node:test'
import assert from 'node:assert/strict'
import { createJohnPoseClock, johnPoseFrame } from '../src/features/finale/model/johnPoseLoop.js'

function clockFixture() {
  let timestamp = 0
  let nextId = 0
  const pending = new Map()
  const frames = []
  const cancelled = []
  const clock = createJohnPoseClock({
    now: () => timestamp,
    requestFrame: (callback) => { const id = ++nextId; pending.set(id, callback); return id },
    cancelFrame: (id) => { cancelled.push(id); pending.delete(id) },
    onFrame: (elapsedMs) => frames.push(elapsedMs),
  })
  return {
    clock, frames, pending, cancelled,
    elapse: (elapsedMs) => { timestamp += elapsedMs },
    draw: () => {
      const next = pending.entries().next().value
      if (!next) return
      const [id, callback] = next
      pending.delete(id)
      callback()
    },
  }
}

test('four poses hold and dissolve in order, wrapping every twenty-four seconds indefinitely', () => {
  for (const cycle of [0, 1, 2, 1000]) {
    for (let pose = 0; pose < 4; pose += 1) {
      const elapsed = cycle * 24000 + pose * 6000
      const held = johnPoseFrame(elapsed + 5299, 4)
      assert.equal(held.current, pose)
      assert.equal(held.next, (pose + 1) % 4)
      assert.equal(held.progress, 0)
      assert.equal(held.opacities[pose], 1)
      const dissolving = johnPoseFrame(elapsed + 5650, 4)
      assert.equal(dissolving.progress, 0.5)
      assert.equal(dissolving.opacities[pose], 0.5)
      assert.equal(dissolving.opacities[(pose + 1) % 4], 0.5)
    }
    assert.deepEqual(johnPoseFrame((cycle + 1) * 24000, 4).opacities, [1, 0, 0, 0])
  }
})

test('each frame shows one held pose or two crossfading poses without a blank or extra person', () => {
  for (let elapsed = 0; elapsed <= 48000; elapsed += 137) {
    const { opacities } = johnPoseFrame(elapsed, 4)
    const visible = opacities.filter((opacity) => opacity > 0)
    assert.ok(visible.length === 1 || visible.length === 2)
    assert.ok(visible.every((opacity) => opacity <= 1))
    assert.ok(Math.abs(opacities.reduce((total, opacity) => total + opacity, 0) - 1) < 1e-12)
  }
  assert.deepEqual(johnPoseFrame(999999, 1).opacities, [1])
})

test('holding or hiding preserves the current dissolve and resumes without elapsed-time catch-up', () => {
  const view = clockFixture()
  view.clock.setRunning(true)
  assert.deepEqual(view.frames, [0])
  view.elapse(5650)
  view.draw()
  assert.equal(johnPoseFrame(view.frames.at(-1), 4).progress, 0.5)
  view.clock.setRunning(false)
  assert.equal(view.pending.size, 0)
  const paused = view.frames.at(-1)
  view.elapse(120000)
  view.draw()
  assert.equal(view.frames.at(-1), paused)
  view.clock.setRunning(true)
  assert.equal(view.frames.at(-1), paused)
  assert.equal(view.pending.size, 1)
  view.elapse(100)
  view.draw()
  assert.equal(view.frames.at(-1), 5750)
  assert.equal(johnPoseFrame(view.frames.at(-1), 4).current, 0)
  view.clock.dispose()
})

test('the pause samples time since the last frame once, and repeated running requests create no extra clocks', () => {
  const view = clockFixture()
  view.clock.setRunning(true)
  view.clock.setRunning(true)
  assert.equal(view.pending.size, 1)
  view.elapse(1000)
  view.draw()
  view.elapse(350)
  view.clock.setRunning(false)
  assert.equal(view.frames.at(-1), 1350)
  const frameCount = view.frames.length
  view.clock.setRunning(false)
  assert.equal(view.frames.length, frameCount)
  assert.equal(view.pending.size, 0)
  view.clock.dispose()
})

test('a disabled loop remains on the first pose and reset restarts an enabled loop from zero', () => {
  const view = clockFixture()
  view.clock.setRunning(false)
  view.clock.reset()
  view.elapse(60000)
  assert.deepEqual(johnPoseFrame(view.frames.at(-1), 4).opacities, [1, 0, 0, 0])
  assert.equal(view.pending.size, 0)
  view.clock.setRunning(true)
  view.elapse(13000)
  view.draw()
  assert.equal(johnPoseFrame(view.frames.at(-1), 4).current, 2)
  view.clock.reset()
  assert.equal(view.frames.at(-1), 0)
  view.elapse(250)
  view.draw()
  assert.equal(view.frames.at(-1), 250)
  view.clock.dispose()
})

test('leaving the slide cancels the pending frame and stale callbacks cannot restart or publish the loop', () => {
  const view = clockFixture()
  view.clock.setRunning(true)
  const stale = [...view.pending.values()][0]
  const frames = [...view.frames]
  view.clock.dispose()
  assert.equal(view.pending.size, 0)
  assert.equal(view.cancelled.length, 1)
  view.elapse(1000)
  stale()
  view.clock.setRunning(true)
  view.clock.reset()
  assert.deepEqual(view.frames, frames)
  assert.equal(view.pending.size, 0)
})
