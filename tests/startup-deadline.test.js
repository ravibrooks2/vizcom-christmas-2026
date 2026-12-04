import test from 'node:test'
import assert from 'node:assert/strict'
import { withStartupDeadline } from '../src/features/startup/model/startupDeadline.js'

test('startup dependency success preserves its value and clears the deadline', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const clearTimeout = context.mock.method(globalThis, 'clearTimeout')
  const value = { ready: true }
  assert.equal(await withStartupDeadline(Promise.resolve(value)), value)
  assert.equal(clearTimeout.mock.callCount(), 1)
  context.mock.timers.tick(60_000)
})

test('startup dependency failure preserves its error and clears the deadline', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const clearTimeout = context.mock.method(globalThis, 'clearTimeout')
  const error = new Error('Chunk unavailable')
  await assert.rejects(withStartupDeadline(Promise.reject(error)), (actual) => actual === error)
  assert.equal(clearTimeout.mock.callCount(), 1)
  context.mock.timers.tick(60_000)
})

test('a stalled startup dependency rejects at its deadline', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const pending = withStartupDeadline(new Promise(() => {}), 200)
  const rejected = assert.rejects(pending, /took too long to load/)
  context.mock.timers.tick(200)
  await rejected
})

test('a late dependency failure is consumed after the deadline', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  let fail
  const dependency = new Promise((_, reject) => { fail = reject })
  const pending = withStartupDeadline(dependency, 100)
  const rejected = assert.rejects(pending, /took too long to load/)
  context.mock.timers.tick(100)
  await rejected
  fail(new Error('Late network error'))
  await Promise.resolve()
})
