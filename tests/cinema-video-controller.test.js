import test from 'node:test'
import assert from 'node:assert/strict'
import { createCinemaVideoController } from '../src/features/draw/hooks/cinemaVideoController.js'

class FakeVideo extends EventTarget {
  paused = true
  ended = false
  readyState = 1
  videoWidth = 360
  videoHeight = 640
  volume = 1
  muted = false
  playCalls = 0
  pauseCalls = 0
  loadCalls = 0
  attributes = new Map()
  playBehavior = null
  _currentTime = 0
  get src() { return this.attributes.get('src') }
  set src(value) { this.attributes.set('src', value) }
  get currentTime() { return this._currentTime }
  set currentTime(value) { this._currentTime = value; this.ended = false }
  getAttribute(name) { return this.attributes.get(name) ?? null }
  removeAttribute(name) { this.attributes.delete(name) }
  emit(name) { this.dispatchEvent(new Event(name)) }
  play() {
    this.playCalls += 1
    this.paused = false
    if (this.playBehavior) return this.playBehavior()
    this.emit('playing')
    return Promise.resolve()
  }
  pause() {
    this.pauseCalls += 1
    if (this.paused) return
    this.paused = true
    this.emit('pause')
  }
  load() { this.loadCalls += 1 }
}

function fixture(video = new FakeVideo()) {
  const eventDocument = new EventTarget()
  eventDocument.hidden = false
  const state = {}
  let holding = false
  let updates = 0
  const options = { source: '/video/rocky-greg.mp4', eventDocument,
    isHolding: () => holding,
    onState: patch => { Object.assign(state, patch); updates += 1 },
  }
  const controller = createCinemaVideoController(video, options)
  return { video, eventDocument, state, controller, options,
    get updates() { return updates },
    hold(value) { holding = value; controller.sync() },
    visibility(hidden) { eventDocument.hidden = hidden; eventDocument.dispatchEvent(new Event('visibilitychange')) },
  }
}

function key(eventDocument, value, options = {}) {
  const event = new Event('keydown', { cancelable: true })
  Object.defineProperties(event, {
    key: { value }, repeat: { value: Boolean(options.repeat) },
    target: { value: options.target ?? eventDocument },
  })
  eventDocument.dispatchEvent(event)
  return event
}

test('starts the local source with sound and uses the encoded dimensions', () => {
  const { video, state, controller } = fixture()
  assert.equal(video.src, '/video/rocky-greg.mp4')
  assert.equal(video.playCalls, 1)
  assert.equal(video.muted, false)
  assert.equal(state.playing, true)
  assert.equal(state.width, 360)
  assert.equal(state.height, 640)
  controller.destroy()
})

test('holding and returning from a hidden tab resume a film that was playing', () => {
  const f = fixture()
  f.hold(true)
  assert.equal(f.video.paused, true)
  f.hold(false)
  assert.equal(f.video.paused, false)
  f.visibility(true)
  assert.equal(f.video.paused, true)
  f.visibility(false)
  assert.equal(f.video.paused, false)
  assert.equal(f.video.playCalls, 3)
  f.controller.destroy()
})

test('holding and tab visibility preserve an explicit user pause', () => {
  const f = fixture()
  f.controller.toggle()
  f.hold(true)
  f.hold(false)
  f.visibility(true)
  f.visibility(false)
  assert.equal(f.video.paused, true)
  assert.equal(f.video.playCalls, 1)
  f.controller.destroy()
})

test('a browser autoplay rejection offers a retry from a user play action', async () => {
  const video = new FakeVideo()
  video.playBehavior = () => {
    video.paused = true
    return Promise.reject(Object.assign(new Error('Gesture required'), { name: 'NotAllowedError' }))
  }
  const f = fixture(video)
  await Promise.resolve()
  assert.equal(f.state.blocked, true)
  video.playBehavior = null
  f.controller.toggle()
  assert.equal(f.state.playing, true)
  assert.equal(f.state.blocked, false)
  f.controller.destroy()
})

test('a pending play rejection cannot undo a newer user pause', async () => {
  const video = new FakeVideo()
  let rejectPlay
  video.playBehavior = () => new Promise((resolve, reject) => { rejectPlay = reject })
  const f = fixture(video)
  f.controller.toggle()
  video.emit('playing') // A queued native event can arrive after pause().
  rejectPlay(new Error('Stale request'))
  await Promise.resolve()
  f.hold(true)
  f.hold(false)
  assert.equal(video.paused, true)
  assert.equal(video.playCalls, 1)
  assert.notEqual(f.state.blocked, true)
  assert.notEqual(f.state.playing, true)
  f.controller.destroy()
})

test('finishing stays on the final frame until an explicit restart', () => {
  const f = fixture()
  f.video._currentTime = 54.903
  f.video.paused = true
  f.video.ended = true
  f.video.emit('ended')
  f.hold(true)
  f.hold(false)
  f.visibility(true)
  f.visibility(false)
  assert.equal(f.state.ended, true)
  assert.equal(f.video.playCalls, 1)
  assert.equal(f.video.currentTime, 54.903)
  f.controller.restart()
  assert.equal(f.video.currentTime, 0)
  assert.equal(f.video.playCalls, 2)
  assert.equal(f.state.ended, false)
  f.controller.destroy()
})

test('Space and P control playback without consuming next-slide keys or form keys', () => {
  const f = fixture()
  assert.equal(key(f.eventDocument, ' ').defaultPrevented, true)
  assert.equal(f.video.paused, true)
  key(f.eventDocument, ' ', { repeat: true })
  assert.equal(f.video.paused, true)
  assert.equal(key(f.eventDocument, 'p').defaultPrevented, true)
  assert.equal(f.video.paused, false)
  assert.equal(key(f.eventDocument, 'ArrowRight').defaultPrevented, false)
  assert.equal(key(f.eventDocument, 'PageDown').defaultPrevented, false)
  assert.equal(key(f.eventDocument, ' ', { target: { closest: () => ({}) } }).defaultPrevented, false)
  assert.equal(f.video.paused, false)
  f.controller.destroy()
})

test('a failed local load can be retried', () => {
  const f = fixture()
  f.video.emit('error')
  assert.match(f.state.error, /could not be loaded/)
  f.controller.retry()
  assert.equal(f.video.loadCalls, 1)
  assert.equal(f.state.error, '')
  assert.equal(f.video.playCalls, 2)
  f.controller.destroy()
})

test('unmute restores native volume if it was dragged to zero', () => {
  const f = fixture()
  f.video.volume = 0
  f.controller.toggleMuted()
  assert.equal(f.video.volume, 1)
  assert.equal(f.video.muted, false)
  f.controller.toggleMuted()
  assert.equal(f.video.muted, true)
  f.controller.destroy()
})

test('teardown releases the source, handlers and pending playback callbacks', async () => {
  const video = new FakeVideo()
  let rejectPlay
  video.playBehavior = () => new Promise((resolve, reject) => { rejectPlay = reject })
  const f = fixture(video)
  f.controller.destroy()
  const updates = f.updates
  rejectPlay(new Error('Stale request'))
  await Promise.resolve()
  video.emit('playing')
  f.visibility(false)
  assert.equal(key(f.eventDocument, ' ').defaultPrevented, false)
  assert.equal(f.updates, updates)
  assert.equal(video.getAttribute('src'), null)
  assert.equal(video.paused, true)
  assert.equal(video.loadCalls, 1)
  assert.equal(video.playCalls, 1)
})

test('development Strict Mode can attach again after clearing the source', () => {
  const f = fixture()
  f.controller.destroy()
  const next = createCinemaVideoController(f.video, f.options)
  assert.equal(f.video.src, '/video/rocky-greg.mp4')
  assert.equal(f.video.paused, false)
  assert.equal(f.video.playCalls, 2)
  next.destroy()
})
