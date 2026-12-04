import test from 'node:test'
import assert from 'node:assert/strict'
import { gsap } from 'gsap'
import { animateConfirmationSlam } from '../src/features/finale/hooks/useConfirmationSlamMotion.js'

function fixture(t, { reduce = false, ready = true, holding = false, hidden = false } = {}) {
  const document = new EventTarget()
  document.hidden = hidden
  const image = new EventTarget()
  image.complete = ready
  image.naturalWidth = ready ? 800 : 0
  const app = {}, confetti = [{}, {}, {}, {}]
  const root = {
    dataset: {}, offsetHeight: 200, offsetWidth: 800, pose: {},
    querySelector: () => image,
    querySelectorAll: () => confetti,
    closest: () => app,
    getBoundingClientRect: () => ({ height: 100, bottom: 600 }),
  }
  const frames = new Map(), timelines = [], impacts = []
  let nextFrame = 0, mediaCallback, mediaCleanup
  const globals = {
    document,
    requestAnimationFrame: (callback) => { frames.set(++nextFrame, callback); return nextFrame },
    cancelAnimationFrame: (id) => frames.delete(id),
  }
  const restoreGlobals = []
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
    restoreGlobals.push(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
  }
  t.mock.method(gsap, 'set', (target, pose) => {
    if (target === root) Object.assign(root.pose, pose)
  })
  t.mock.method(gsap, 'timeline', (options) => {
    const timeline = {
      options, steps: [], plays: 0, pauses: 0, resumes: 0, killed: false,
      set(target, properties, at) { this.steps.push({ target, properties, at }); return this },
      to(target, properties, at) { this.steps.push({ target, properties, at }); return this },
      play() { this.plays += 1; return this },
      pause() { this.pauses += 1; return this },
      resume() { this.resumes += 1; return this },
      kill() { this.killed = true },
    }
    timelines.push(timeline)
    return timeline
  })
  const rebuild = (nextReduce) => {
    mediaCleanup?.()
    const context = {
      conditions: { reduce: nextReduce, animate: !nextReduce },
      add(name, callback) { this[name] = callback },
    }
    mediaCleanup = mediaCallback(context)
  }
  t.mock.method(gsap, 'matchMedia', () => ({
    add(queries, callback) { void queries; mediaCallback = callback; rebuild(reduce) },
    revert() { mediaCleanup?.(); mediaCleanup = null },
  }))
  const playback = { holding, sync: null }
  const completed = { current: false }, impacted = { current: false }
  const mount = () => animateConfirmationSlam(root, playback, completed, impacted,
    () => impacts.push({ phase: root.dataset.confirmationMotion, opacity: root.pose.autoAlpha }))
  const cleanup = mount()
  t.after(() => {
    cleanup()
    restoreGlobals.forEach(restore => restore())
  })
  const flushFrame = () => {
    const callbacks = [...frames.values()]
    frames.clear()
    callbacks.forEach(callback => callback())
  }
  const impact = (timeline = timelines.at(-1)) =>
    timeline.steps.find(({ target, properties }) => target === root && properties.rotation === 0.18).properties.onStart()
  const loadImage = () => {
    image.complete = true
    image.naturalWidth = 800
    image.dispatchEvent(new Event('load'))
  }
  return { root, app, confetti, document, playback, completed, impacted, timelines, impacts,
    frames, flushFrame, impact, loadImage, rebuild, cleanup, mount }
}

test('the impact cue fires at the slam contact, retaining drop, shake and confetti timing', (t) => {
  const f = fixture(t)
  assert.equal(f.timelines.length, 0)
  assert.deepEqual(f.impacts, [])
  f.flushFrame()
  const timeline = f.timelines[0]
  assert.equal(timeline.plays, 1)
  const rootSteps = timeline.steps.filter(({ target }) => target === f.root)
  assert.equal(rootSteps[0].at, 0.8)
  assert.equal(rootSteps[1].properties.duration, 0.5)
  rootSteps[1].properties.onStart()
  assert.equal(f.root.dataset.confirmationMotion, 'dropping')
  assert.deepEqual(f.impacts, [])
  f.impact()
  f.impact()
  assert.equal(f.root.dataset.confirmationMotion, 'impact')
  assert.equal(f.impacts.length, 1)
  assert.equal(f.impacts[0].phase, 'impact')
  assert.equal(timeline.steps.find(({ target }) => target === f.app).at, 1.3)
  assert.equal(timeline.steps.find(({ target }) => target === f.confetti[0]).at, 1.3)
  timeline.options.onComplete()
  assert.equal(f.completed.current, true)
  assert.equal(f.root.dataset.confirmationMotion, 'settled')
  assert.equal(f.impacts.length, 1)
})

test('reduced motion waits for image readiness, visibility and holding before its displayed impact', (t) => {
  const f = fixture(t, { reduce: true, ready: false, holding: true, hidden: true })
  assert.equal(f.frames.size, 0)
  f.loadImage()
  f.playback.holding = false
  f.playback.sync()
  assert.equal(f.frames.size, 0)
  f.document.hidden = false
  f.document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(f.frames.size, 1)
  assert.deepEqual(f.impacts, [], 'The cue waits for layout rather than running in the mounting effect')
  f.flushFrame()
  assert.equal(f.timelines.length, 0)
  assert.deepEqual(f.impacts, [{ phase: 'settled', opacity: 1 }])
  f.playback.sync()
  f.flushFrame()
  assert.equal(f.impacts.length, 1)
})

test('a queued reduced-motion placement rechecks holding and tab visibility on its frame', (t) => {
  const f = fixture(t, { reduce: true })
  f.document.hidden = true
  f.flushFrame()
  assert.deepEqual(f.impacts, [])
  f.document.hidden = false
  f.playback.holding = true
  f.playback.sync()
  f.flushFrame()
  assert.deepEqual(f.impacts, [])
  f.playback.holding = false
  f.playback.sync()
  f.flushFrame()
  assert.equal(f.impacts.length, 1)
})

test('holding and hidden tabs suppress stale impact callbacks and pause the slam until resumed', (t) => {
  const f = fixture(t)
  f.flushFrame()
  const timeline = f.timelines[0]
  f.playback.holding = true
  f.playback.sync()
  f.impact()
  assert.equal(timeline.pauses, 1)
  assert.deepEqual(f.impacts, [])
  f.playback.holding = false
  f.document.hidden = true
  f.document.dispatchEvent(new Event('visibilitychange'))
  f.impact()
  assert.deepEqual(f.impacts, [])
  f.document.hidden = false
  f.document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(timeline.resumes, 1)
  f.impact()
  assert.equal(f.impacts.length, 1)
})

test('unmount cancels queued placement and makes old timeline callbacks inert', (t) => {
  const queued = fixture(t, { reduce: true })
  queued.cleanup()
  queued.flushFrame()
  assert.deepEqual(queued.impacts, [])
  assert.equal(queued.playback.sync, null)
})

test('cancelled animation callbacks cannot emit an impact or restore the old motion state', (t) => {
  const f = fixture(t)
  f.flushFrame()
  const timeline = f.timelines[0]
  f.cleanup()
  assert.equal(timeline.killed, true)
  timeline.steps.find(({ properties }) => properties.onStart).properties.onStart()
  f.impact()
  timeline.options.onComplete()
  assert.deepEqual(f.impacts, [])
  assert.equal(f.root.dataset.confirmationMotion, undefined)
  assert.equal(f.completed.current, false)
})

test('switching motion preferences before contact reports one visible impact and rejects old callbacks', (t) => {
  const f = fixture(t)
  f.flushFrame()
  const oldTimeline = f.timelines[0]
  f.rebuild(true)
  f.impact(oldTimeline)
  assert.deepEqual(f.impacts, [])
  f.flushFrame()
  assert.deepEqual(f.impacts, [{ phase: 'settled', opacity: 1 }])
  f.rebuild(false)
  f.flushFrame()
  assert.equal(f.impacts.length, 1)
  assert.equal(f.timelines.length, 1, 'Completed artwork does not replay its drop')
})

test('StrictMode setup replay preserves one impact for the logical artwork', (t) => {
  const f = fixture(t, { reduce: true })
  f.cleanup()
  const cleanupReplay = f.mount()
  f.flushFrame()
  assert.equal(f.impacts.length, 1)
  cleanupReplay()
  f.mount()
  f.flushFrame()
  assert.equal(f.impacts.length, 1)
  assert.equal(f.root.dataset.confirmationMotion, 'settled')
})
