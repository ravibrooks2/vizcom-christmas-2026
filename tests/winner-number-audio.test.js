import test from 'node:test'
import assert from 'node:assert/strict'
import { createWinnerNumberAudio } from '../src/features/draw/audio/winnerNumberAudio.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))
const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}
const blocked = () => new DOMException('User interaction required', 'NotAllowedError')

function fixture(baseUrl = '/presentation/') {
  const clips = [], events = []
  const listeners = new Map()
  const gestureTarget = new EventTarget()
  const originalAdd = gestureTarget.addEventListener.bind(gestureTarget)
  const originalRemove = gestureTarget.removeEventListener.bind(gestureTarget)
  gestureTarget.addEventListener = (type, listener, capture) => {
    listeners.set(type, listener)
    originalAdd(type, listener, capture)
  }
  gestureTarget.removeEventListener = (type, listener, capture) => {
    listeners.delete(type)
    originalRemove(type, listener, capture)
  }
  const controller = createWinnerNumberAudio({
    baseUrl, gestureTarget,
    audioFactory: (src) => {
      const clip = {
        src, currentTime: 0, plays: 0, pauses: 0, loads: 0, responses: [],
        play() {
          this.plays += 1
          events.push(`play:${src.split('/').at(-1)}`)
          const response = this.responses.shift()
          if (response instanceof Error) throw response
          return response ?? Promise.resolve()
        },
        pause() { this.pauses += 1; events.push(`pause:${src.split('/').at(-1)}`) },
        load() { this.loads += 1 },
        removeAttribute(name) { assert.equal(name, 'src'); this.released = true },
      }
      clips.push(clip)
      return clip
    },
  })
  return { controller, clips, events, listeners, gestureTarget }
}

test('draw and decision clips preload under the presentation base URL with looping suspense tracks', () => {
  const { controller, clips } = fixture('/show')
  assert.deepEqual(clips.map(clip => clip.src), [
    '/show/audio/drum-roll-start.m4a', '/show/audio/drum-roll-end.wav', '/show/audio/cha-ching.m4a',
    '/show/audio/jeopardy-theme.m4a', '/show/audio/jackpot.m4a', '/show/audio/nfl_theme.m4a',
    '/show/audio/dramatic-thud.m4a', '/show/audio/time-rewind.m4a',
    '/show/audio/fail-horn.m4a',
  ])
  assert.ok(clips.every(clip => clip.preload === 'auto' && clip.loads === 1 && clip.plays === 0))
  assert.deepEqual(clips.map(clip => clip.loop), [true, false, false, true, false, false, false, false, false])
  controller.dispose()
})

test('typing keeps the current roll uninterrupted and reel landings play each ending once', async () => {
  const { controller, clips, events } = fixture()
  controller.startRolling()
  clips[0].currentTime = 4
  const pauses = clips[0].pauses
  controller.startRolling()
  assert.equal(clips[0].plays, 1)
  assert.equal(clips[0].pauses, pauses)
  assert.equal(clips[0].currentTime, 4)
  controller.finishNumber()
  controller.finishNumber()
  assert.equal(clips[0].currentTime, 0)
  assert.equal(clips[1].plays, 1)
  assert.ok(events.lastIndexOf('pause:drum-roll-start.m4a') < events.indexOf('play:drum-roll-end.wav'))
  controller.revealLogos()
  controller.revealLogos()
  assert.deepEqual(clips.slice(0, 3).map(clip => clip.plays), [1, 1, 1])
  assert.ok(events.lastIndexOf('pause:drum-roll-end.wav') < events.indexOf('play:cha-ching.m4a'))
  await flush()
  controller.dispose()
})

test('a new numeric preview starts a fresh roll and allows another settled ending', async () => {
  const { controller, clips } = fixture()
  controller.startRolling()
  controller.finishNumber()
  clips[1].currentTime = 1
  controller.startRolling()
  assert.equal(clips[1].currentTime, 0)
  controller.finishNumber()
  assert.deepEqual(clips.slice(0, 3).map(clip => clip.plays), [2, 2, 0])
  await flush()
  controller.dispose()
})

test('blocked autoplay retries the current cue on a real gesture and removes listeners after success', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  clips[0].responses.push(Promise.reject(blocked()))
  controller.startRolling()
  await flush()
  assert.equal(listeners.size, 2)
  gestureTarget.dispatchEvent(new Event('keydown'))
  await flush()
  assert.equal(clips[0].plays, 2)
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('pointerdown'))
  assert.equal(clips[0].plays, 2)
  controller.dispose()
})

test('the first gesture can retry before the original autoplay promise rejects', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const pending = deferred()
  clips[0].responses.push(pending.promise)
  controller.startRolling()
  gestureTarget.dispatchEvent(new Event('pointerdown'))
  await flush()
  pending.reject(blocked())
  await flush()
  assert.equal(clips[0].plays, 2)
  assert.equal(listeners.size, 0, 'The stale first rejection must not restore gesture listeners')
  controller.dispose()
})

test('stopping cancels a pending roll and a late successful play cannot revive it', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const pending = deferred()
  clips[0].responses.push(pending.promise)
  controller.startRolling()
  controller.stop()
  const paused = clips[0].pauses
  assert.equal(listeners.size, 0)
  pending.resolve()
  await flush()
  assert.equal(clips[0].pauses, paused + 1)
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.equal(clips[0].plays, 1)
  controller.dispose()
})

test('a rejected stale roll never retries after the Vizcom cue replaces it', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const pending = deferred()
  clips[0].responses.push(pending.promise)
  controller.startRolling()
  controller.revealLogos()
  await flush()
  pending.reject(blocked())
  await flush()
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.deepEqual(clips.slice(0, 3).map(clip => clip.plays), [1, 0, 1])
  controller.dispose()
})

test('a delayed old roll resolution cannot pause a new roll using the same audio element', async () => {
  const { controller, clips } = fixture()
  const pending = deferred()
  clips[0].responses.push(pending.promise)
  controller.startRolling()
  controller.finishNumber()
  controller.startRolling()
  await flush()
  const pauses = clips[0].pauses
  pending.resolve()
  await flush()
  assert.equal(clips[0].pauses, pauses)
  assert.equal(clips[0].plays, 2)
  controller.dispose()
})

test('synchronous autoplay failures retry safely and non-policy media failures never reject the draw', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  clips[0].responses.push(blocked())
  assert.doesNotThrow(() => controller.startRolling())
  assert.equal(listeners.size, 2)
  gestureTarget.dispatchEvent(new Event('keydown'))
  await flush()
  clips[1].responses.push(Promise.reject(new Error('Missing audio file')))
  assert.doesNotThrow(() => controller.finishNumber())
  await flush()
  assert.equal(listeners.size, 0)
  controller.dispose()
})

test('dispose stops and releases every clip and all future commands remain silent', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  clips[0].responses.push(Promise.reject(blocked()))
  controller.startRolling()
  await flush()
  controller.dispose()
  controller.dispose()
  controller.startRolling()
  controller.finishNumber()
  controller.revealLogos()
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.equal(listeners.size, 0)
  assert.deepEqual(clips.slice(0, 3).map(clip => clip.plays), [1, 0, 0])
  assert.ok(clips.every(clip => clip.released && clip.currentTime === 0))
})

test('unavailable media construction and seeking do not prevent any draw transition', async () => {
  const unavailable = createWinnerNumberAudio({ audioFactory() { throw new Error('Unavailable') } })
  assert.doesNotThrow(() => {
    unavailable.startRolling(); unavailable.finishNumber(); unavailable.revealLogos(); unavailable.dispose()
  })
  const broken = createWinnerNumberAudio({ audioFactory: () => ({
    load() {}, play() { throw new Error('Unavailable') }, pause() { throw new Error('Unavailable') },
    set currentTime(value) { void value; throw new Error('No metadata') },
  }) })
  assert.doesNotThrow(() => {
    broken.startRolling(); broken.finishNumber(); broken.revealLogos(); broken.stop(); broken.dispose()
  })
  await flush()
})

test('the countdown stays continuous for a round and a different round starts it from the beginning', async () => {
  const { controller, clips } = fixture()
  const countdown = clips[3]
  controller.startCountdown('prize-1:round-1')
  countdown.currentTime = 8.5
  const pauses = countdown.pauses
  controller.startCountdown('prize-1:round-1')
  assert.equal(countdown.plays, 1)
  assert.equal(countdown.currentTime, 8.5)
  assert.equal(countdown.pauses, pauses)
  controller.startCountdown('prize-1:round-2')
  assert.equal(countdown.plays, 2)
  assert.equal(countdown.currentTime, 0)
  await flush()
  controller.dispose()
})

test('take and risk choices stop suspense before playing and repeat only for a different round', async () => {
  const { controller, clips, events } = fixture()
  controller.startCountdown('first')
  controller.takePrize('first')
  controller.takePrize('first')
  assert.equal(clips[4].plays, 1)
  assert.ok(events.lastIndexOf('pause:jeopardy-theme.m4a') < events.indexOf('play:jackpot.m4a'))
  controller.takePrize('second')
  assert.equal(clips[4].plays, 2)
  controller.startCountdown('third')
  controller.riskPrize('third')
  controller.riskPrize('third')
  assert.equal(clips[5].plays, 1)
  assert.ok(events.lastIndexOf('pause:jeopardy-theme.m4a') < events.indexOf('play:nfl_theme.m4a'))
  controller.riskPrize('fourth')
  assert.equal(clips[5].plays, 2)
  await flush()
  controller.dispose()
})

test('the entry slam cuts the matching NFL cue and ignores duplicate and stale impacts', async () => {
  const { controller, clips, events } = fixture()
  controller.riskPrize('round-2')
  clips[5].currentTime = 1.25
  const pauses = clips[5].pauses
  controller.slamEntry('round-1')
  assert.equal(clips[5].pauses, pauses)
  assert.equal(clips[6].plays, 0)
  controller.slamEntry('round-2')
  assert.equal(clips[5].currentTime, 0)
  assert.equal(clips[6].plays, 1)
  assert.ok(events.lastIndexOf('pause:nfl_theme.m4a') < events.indexOf('play:dramatic-thud.m4a'))
  controller.slamEntry('round-2')
  assert.equal(clips[6].plays, 1)
  controller.rewindPrize('round-2')
  controller.slamEntry('round-2')
  assert.equal(clips[6].plays, 1, 'A late impact cannot replace a timeout cue')
  assert.equal(clips[7].plays, 1)
  await flush()
  controller.dispose()
})

test('rewind-only transitions play once per round without adding a timeout horn', async () => {
  const { controller, clips, events } = fixture()
  controller.startCountdown('round-1')
  controller.rewindPrize('round-1')
  controller.rewindPrize('round-1')
  assert.equal(clips[7].plays, 1)
  assert.ok(events.lastIndexOf('pause:jeopardy-theme.m4a') < events.indexOf('play:time-rewind.m4a'))
  controller.rewindPrize('round-2')
  assert.equal(clips[7].plays, 2)
  assert.equal(clips[8].plays, 0)
  await flush()
  controller.dispose()
})

test('holding pauses preserve countdown position and same-round cues remain paused until resume', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  controller.startCountdown('round-1')
  await flush()
  clips[3].currentTime = 9.75
  controller.pause()
  controller.pause()
  controller.startCountdown('round-1')
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.equal(clips[3].currentTime, 9.75)
  assert.equal(clips[3].plays, 1)
  assert.equal(listeners.size, 0)
  controller.resume()
  controller.resume()
  assert.equal(clips[3].plays, 2)
  assert.equal(clips[3].currentTime, 9.75)
  await flush()
  controller.dispose()
})

test('a decision made while paused replaces the desired cue without playing until resume', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  controller.startCountdown('round-1')
  controller.pause()
  controller.takePrize('round-1')
  controller.takePrize('round-1')
  controller.riskPrize('round-2')
  gestureTarget.dispatchEvent(new Event('pointerdown'))
  assert.equal(listeners.size, 0)
  assert.equal(clips[3].currentTime, 0)
  assert.equal(clips[4].plays, 0)
  assert.equal(clips[5].plays, 0)
  controller.resume()
  assert.equal(clips[5].plays, 1)
  assert.equal(clips[4].plays, 0, 'An obsolete queued cue must never play on resume')
  await flush()
  controller.dispose()
})

test('late playback resolutions and rejected autoplay cannot escape a holding pause', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const pending = deferred()
  clips[3].responses.push(pending.promise)
  controller.startCountdown('round-1')
  clips[3].currentTime = 3.5
  controller.pause()
  const pauses = clips[3].pauses
  pending.resolve()
  await flush()
  assert.equal(clips[3].pauses, pauses + 1)
  assert.equal(clips[3].currentTime, 3.5)
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.equal(clips[3].plays, 1)
  controller.resume()
  assert.equal(clips[3].plays, 2)
  assert.equal(clips[3].currentTime, 3.5)
  await flush()
  controller.dispose()
})

test('a finished choice sting remains finished across pause and resume', async () => {
  const { controller, clips } = fixture()
  controller.takePrize('round-1')
  await flush()
  clips[4].onended()
  controller.pause()
  controller.resume()
  controller.takePrize('round-1')
  assert.equal(clips[4].plays, 1)
  controller.takePrize('round-2')
  assert.equal(clips[4].plays, 2)
  await flush()
  controller.dispose()
})

test('stopping while paused does not allow a new cue to escape before resume', async () => {
  const { controller, clips } = fixture()
  controller.startCountdown('round-1')
  controller.pause()
  controller.stop()
  controller.startCountdown('round-2')
  assert.equal(clips[3].plays, 1)
  controller.resume()
  assert.equal(clips[3].plays, 2)
  assert.equal(clips[3].currentTime, 0)
  await flush()
  controller.dispose()
})

test('timeout starts horn and rewind together after stopping countdown, and redraw requests preserve both', async () => {
  const { controller, clips, events } = fixture()
  controller.startCountdown('round-1')
  clips[3].currentTime = 7
  controller.timeoutPrize('round-1')
  assert.equal(clips[3].currentTime, 0)
  assert.equal(clips[8].plays, 1)
  assert.equal(clips[7].plays, 1)
  const hornStart = events.indexOf('play:fail-horn.m4a')
  assert.ok(events.lastIndexOf('pause:jeopardy-theme.m4a') < hornStart)
  assert.equal(events[hornStart + 1], 'play:time-rewind.m4a', 'Both requests run together without a pause between them')
  clips[8].currentTime = 0.8
  clips[7].currentTime = 0.7
  const pauses = [clips[8].pauses, clips[7].pauses]
  controller.timeoutPrize('round-1')
  controller.rewindPrize('round-1')
  controller.slamEntry('round-1')
  assert.deepEqual([clips[8].plays, clips[7].plays, clips[6].plays], [1, 1, 0])
  assert.deepEqual([clips[8].pauses, clips[7].pauses], pauses)
  assert.deepEqual([clips[8].currentTime, clips[7].currentTime], [0.8, 0.7])
  await flush()
  controller.dispose()
})

test('either timeout sound can end without stopping or replaying its partner', async (t) => {
  for (const finished of [7, 8]) await t.test(`clip ${finished} ends first`, async () => {
    const { controller, clips } = fixture()
    const continuing = finished === 7 ? 8 : 7
    controller.timeoutPrize('round-1')
    await flush()
    clips[continuing].currentTime = 1.1
    const pauses = clips[continuing].pauses
    clips[finished].onended()
    controller.rewindPrize('round-1')
    assert.equal(clips[continuing].pauses, pauses)
    controller.pause()
    controller.resume()
    assert.equal(clips[finished].plays, 1, 'An ended partner must not replay on resume')
    assert.equal(clips[continuing].plays, 2)
    assert.equal(clips[continuing].currentTime, 1.1)
    await flush()
    controller.dispose()
  })
})

test('holding pauses and resumes both overlapping clips at their individual positions', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  controller.timeoutPrize('round-1')
  await flush()
  clips[8].currentTime = 0.9
  clips[7].currentTime = 0.4
  controller.pause()
  controller.rewindPrize('round-1')
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.equal(listeners.size, 0)
  assert.deepEqual([clips[8].plays, clips[7].plays], [1, 1])
  controller.resume()
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 2])
  assert.deepEqual([clips[8].currentTime, clips[7].currentTime], [0.9, 0.4])
  await flush()
  controller.dispose()
})

test('an autoplay-blocked timeout clip retries without replaying its successful or ended partner', async (t) => {
  for (const blockedClip of [7, 8]) await t.test(`clip ${blockedClip} is blocked`, async () => {
    const { controller, clips, listeners, gestureTarget } = fixture()
    const successful = blockedClip === 7 ? 8 : 7
    clips[blockedClip].responses.push(Promise.reject(blocked()))
    controller.timeoutPrize('round-1')
    await flush()
    clips[successful].onended()
    assert.equal(listeners.size, 2, 'Ending the partner must preserve the blocked clip retry')
    gestureTarget.dispatchEvent(new Event('pointerdown'))
    await flush()
    assert.equal(clips[blockedClip].plays, 2)
    assert.equal(clips[successful].plays, 1)
    assert.equal(listeners.size, 0)
    controller.dispose()
  })
})

test('two blocked timeout sounds retry independently until both have succeeded', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  clips[8].responses.push(Promise.reject(blocked()))
  clips[7].responses.push(Promise.reject(blocked()), blocked())
  controller.timeoutPrize('round-1')
  await flush()
  gestureTarget.dispatchEvent(new Event('keydown'))
  await flush()
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 2])
  assert.equal(listeners.size, 2)
  gestureTarget.dispatchEvent(new Event('keydown'))
  await flush()
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 3])
  assert.equal(listeners.size, 0)
  controller.dispose()
})

test('early gesture successes for both clips ignore their older autoplay rejections', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const horn = deferred(), rewind = deferred()
  clips[8].responses.push(horn.promise)
  clips[7].responses.push(rewind.promise)
  controller.timeoutPrize('round-1')
  gestureTarget.dispatchEvent(new Event('pointerdown'))
  await flush()
  horn.reject(blocked())
  rewind.reject(blocked())
  await flush()
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 2])
  controller.dispose()
})

test('one missing timeout asset cannot disable autoplay retry for its surviving partner', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  clips[8].responses.push(Promise.reject(new Error('Missing horn')))
  clips[7].responses.push(Promise.reject(blocked()))
  controller.timeoutPrize('round-1')
  await flush()
  assert.equal(listeners.size, 2)
  gestureTarget.dispatchEvent(new Event('keydown'))
  await flush()
  assert.deepEqual([clips[8].plays, clips[7].plays], [1, 2])
  assert.equal(listeners.size, 0)
  controller.dispose()
})

test('paused overlapping play promises cannot revive either sound or reset their positions', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const horn = deferred(), rewind = deferred()
  clips[8].responses.push(horn.promise)
  clips[7].responses.push(rewind.promise)
  controller.timeoutPrize('round-1')
  clips[8].currentTime = 0.6
  clips[7].currentTime = 0.2
  controller.pause()
  const pauses = [clips[8].pauses, clips[7].pauses]
  horn.resolve()
  rewind.resolve()
  await flush()
  assert.deepEqual([clips[8].pauses, clips[7].pauses], pauses.map(value => value + 1))
  assert.deepEqual([clips[8].currentTime, clips[7].currentTime], [0.6, 0.2])
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.deepEqual([clips[8].plays, clips[7].plays], [1, 1])
  controller.resume()
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 2])
  await flush()
  controller.dispose()
})

test('stop and dispose cancel both overlapping sessions including late play resolutions', async (t) => {
  for (const action of ['stop', 'dispose']) await t.test(action, async () => {
    const { controller, clips, listeners, gestureTarget } = fixture()
    const horn = deferred(), rewind = deferred()
    clips[8].responses.push(horn.promise)
    clips[7].responses.push(rewind.promise)
    controller.timeoutPrize('round-1')
    controller[action]()
    const pauses = [clips[8].pauses, clips[7].pauses]
    horn.resolve()
    rewind.resolve()
    await flush()
    assert.deepEqual([clips[8].pauses, clips[7].pauses], pauses.map(value => value + 1))
    assert.deepEqual([clips[8].currentTime, clips[7].currentTime], [0, 0])
    assert.equal(listeners.size, 0)
    gestureTarget.dispatchEvent(new Event('keydown'))
    assert.deepEqual([clips[8].plays, clips[7].plays], [1, 1])
    if (action === 'dispose') assert.ok(clips.every(clip => clip.released))
    controller.dispose()
  })
})

test('obsolete blocked timeout sessions cannot return after a new draw starts', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  const horn = deferred(), rewind = deferred()
  clips[8].responses.push(horn.promise)
  clips[7].responses.push(rewind.promise)
  controller.timeoutPrize('round-1')
  controller.startRolling()
  await flush()
  horn.reject(blocked())
  rewind.reject(blocked())
  await flush()
  assert.equal(listeners.size, 0)
  gestureTarget.dispatchEvent(new Event('pointerdown'))
  assert.deepEqual([clips[8].plays, clips[7].plays, clips[0].plays], [1, 1, 1])
  controller.dispose()
})

test('a new timeout round replaces both clips without letting older resolutions pause them', async () => {
  const { controller, clips } = fixture()
  const horn = deferred(), rewind = deferred()
  clips[8].responses.push(horn.promise)
  clips[7].responses.push(rewind.promise)
  controller.timeoutPrize('round-1')
  controller.timeoutPrize('round-2')
  await flush()
  const pauses = [clips[8].pauses, clips[7].pauses]
  horn.resolve()
  rewind.resolve()
  await flush()
  assert.deepEqual([clips[8].pauses, clips[7].pauses], pauses)
  assert.deepEqual([clips[8].plays, clips[7].plays], [2, 2])
  controller.startCountdown('round-3')
  assert.deepEqual([clips[8].currentTime, clips[7].currentTime], [0, 0])
  assert.deepEqual([clips[8].pauses, clips[7].pauses], pauses.map(value => value + 1))
  controller.dispose()
})

test('a timeout requested during holding queues both sounds until resume', async () => {
  const { controller, clips, listeners, gestureTarget } = fixture()
  controller.pause()
  controller.timeoutPrize('round-1')
  controller.rewindPrize('round-1')
  gestureTarget.dispatchEvent(new Event('keydown'))
  assert.deepEqual([clips[8].plays, clips[7].plays], [0, 0])
  assert.equal(listeners.size, 0)
  controller.resume()
  assert.deepEqual([clips[8].plays, clips[7].plays], [1, 1])
  await flush()
  controller.dispose()
})
