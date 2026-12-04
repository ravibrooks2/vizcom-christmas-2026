import test from 'node:test'
import assert from 'node:assert/strict'
import { gsap } from 'gsap'
import { FINAL_SYMBOL, FINAL_SYMBOL_ROW, SYMBOLS } from '../src/features/draw/model/winnerNumberSlots.js'
import {
  animateWinnerNumberCounter,
  WINNER_NUMBER_ROLL_DURATION_SECONDS,
  WINNER_NUMBER_PREVIEW_DURATION_SECONDS,
  WINNER_NUMBER_SETTLE_DURATION_SECONDS,
  WINNER_NUMBER_DEBOUNCE_MS,
  WINNER_NUMBER_REEL_DELAY_MS,
  WINNER_NUMBER_HOLD_MS,
  WINNER_NUMBER_CHA_CHING_DELAY_MS,
} from '../src/features/draw/hooks/useWinnerNumberCounter.js'

function fakePreference(matches = false) {
  const preference = new EventTarget()
  preference.matches = matches
  preference.setMatches = (next) => {
    preference.matches = next
    preference.dispatchEvent(new Event('change'))
  }
  return preference
}

function fakeStyle() {
  const properties = new Map()
  return {
    setProperty: (name, value) => properties.set(name, value),
    getPropertyValue: (name) => properties.get(name) ?? '',
  }
}

function fakeDisplay(trackCount = 2) {
  const attributes = new Map()
  const tracks = Array.from({ length: trackCount }, () => ({ style: fakeStyle() }))
  const placeholder = { textContent: '' }
  const display = {
    tracks,
    placeholder,
    querySelectorAll: (selector) => selector === '[data-winner-slot-track]' ? tracks : [],
    querySelector: (selector) => selector === '[data-winner-slot-placeholder]' ? placeholder : null,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name) ?? null,
    removeAttribute: (name) => attributes.delete(name),
  }
  Object.defineProperty(display, 'textContent', {
    set() { assert.fail('Writing root textContent would destroy the slot tracks') },
  })
  return display
}

const fakeCounter = (positions = [0, 2]) => ({ reels: positions.map(position => ({ position })) })
const positions = (display) => display.tracks.map(track => Number(track.style.getPropertyValue('--slot-position')))
const motions = (display) => display.tracks.map(track => Number(track.style.getPropertyValue('--slot-motion')))
const slotValue = (display) => display.getAttribute('data-slot-value')
const staticMode = (display) => display.getAttribute('data-slot-static')

function mockAnimation(t) {
  const animations = []
  t.mock.method(gsap, 'to', (reel, properties) => {
    const animation = {
      reel, properties, from: reel.position, kill: t.mock.fn(),
      update(position) { reel.position = position; properties.onUpdate() },
      complete() { reel.position = properties.position; properties.onComplete?.() },
    }
    animations.push(animation)
    return animation
  })
  return animations
}

function assertNumericLoop(animation) {
  assert.equal(animation.properties.repeat, -1)
  assert.equal(animation.properties.ease, 'none')
  assert.equal(animation.properties.onComplete, undefined)
  assert.ok(animation.from >= 0 && animation.from < 10)
  assert.ok(animation.properties.position < 20, 'The loop must remain inside the repeated numeric rows')
}

const complete = (animations) => animations.forEach(animation => animation.complete())

function recordAudio(events) {
  return {
    startRolling: () => events.push('roll'),
    finishNumber: () => events.push('end'),
    revealLogos: () => events.push('logos'),
    stop: () => events.push('stop'),
  }
}

test('the drum roll continues through numeric deceleration and ends only after both reels land', (t) => {
  const animations = mockAnimation(t), events = []
  const display = fakeDisplay(), counter = fakeCounter()
  const options = { motionQuery: fakePreference(), audio: recordAudio(events) }
  const cancelRolling = animateWinnerNumberCounter(display, '', counter, options)
  assert.deepEqual(events, ['roll'])
  cancelRolling()
  assert.deepEqual(events, ['roll'], 'Editing must preserve the current roll')
  const cancelPreview = animateWinnerNumberCounter(display, '42', counter, options)
  t.after(cancelPreview)
  assert.deepEqual(events, ['roll', 'roll'])
  animations[2].complete()
  assert.deepEqual(events, ['roll', 'roll'])
  animations[3].complete()
  assert.deepEqual(events, ['roll', 'roll', 'end'])
  complete(animations)
  assert.deepEqual(events, ['roll', 'roll', 'end'], 'Repeated landing callbacks cannot repeat a cue')
})

test('Enter stops the roll immediately and starts cha-ching after exactly 600 ms', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t), events = []
  const display = fakeDisplay(), counter = fakeCounter()
  const options = { motionQuery: fakePreference(), audio: recordAudio(events) }
  const cancelPreview = animateWinnerNumberCounter(display, '42', counter, options)
  cancelPreview()
  const cancelFinal = animateWinnerNumberCounter(display, '42', counter, {
    ...options, settling: true, onComplete: () => events.push('announced'),
  })
  t.after(cancelFinal)
  assert.deepEqual(events, ['roll', 'end'])
  complete(animations.slice(0, 2))
  assert.deepEqual(events, ['roll', 'end'], 'Cancelled numeric callbacks cannot play their ending')
  t.mock.timers.tick(WINNER_NUMBER_CHA_CHING_DELAY_MS - 1)
  assert.deepEqual(events, ['roll', 'end'])
  t.mock.timers.tick(1)
  assert.deepEqual(events, ['roll', 'end', 'logos'])
  animations[2].complete()
  assert.deepEqual(events, ['roll', 'end', 'logos'])
  animations[3].complete()
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  assert.deepEqual(events, ['roll', 'end', 'logos'])
  complete(animations)
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS)
  assert.deepEqual(events, ['roll', 'end', 'logos', 'announced'])
})

test('cancelling confirmation prevents its old logo callbacks from making a sound', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t), events = []
  const cancel = animateWinnerNumberCounter(fakeDisplay(), '42', fakeCounter(), {
    settling: true, motionQuery: fakePreference(), audio: recordAudio(events),
  })
  cancel()
  complete(animations)
  t.mock.timers.tick(1000)
  assert.deepEqual(events, ['end'])
})

test('inactive or malformed entries stop the current audio without completion stings', (t) => {
  mockAnimation(t)
  const events = []
  for (const [value, extra] of [['42', { active: false }], ['abc', {}], ['', { settling: true }]]) {
    const cancel = animateWinnerNumberCounter(fakeDisplay(), value, fakeCounter(), {
      motionQuery: fakePreference(), audio: recordAudio(events), ...extra,
    })
    cancel()
  }
  assert.deepEqual(events, ['stop', 'stop', 'stop'])
})

test('reduced-motion entry stays open for the 600 ms cha-ching delay and subsequent hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  mockAnimation(t)
  const events = [], display = fakeDisplay(), counter = fakeCounter()
  const options = { motionQuery: fakePreference(true), audio: recordAudio(events) }
  const cancelPreview = animateWinnerNumberCounter(display, '42', counter, options)
  assert.deepEqual(events, ['roll'])
  t.mock.timers.tick(WINNER_NUMBER_REEL_DELAY_MS - 1)
  assert.deepEqual(events, ['roll'])
  t.mock.timers.tick(1)
  assert.deepEqual(events, ['roll', 'end'])
  cancelPreview()
  const cancelFinal = animateWinnerNumberCounter(display, '42', counter, {
    ...options, settling: true, onComplete: () => events.push('announced'),
  })
  t.after(cancelFinal)
  assert.deepEqual(events, ['roll', 'end', 'end'])
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  t.mock.timers.tick(WINNER_NUMBER_CHA_CHING_DELAY_MS - 1)
  assert.deepEqual(events, ['roll', 'end', 'end'])
  t.mock.timers.tick(1)
  assert.deepEqual(events, ['roll', 'end', 'end', 'logos'])
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS - 1)
  assert.deepEqual(events, ['roll', 'end', 'end', 'logos'])
  t.mock.timers.tick(1)
  assert.deepEqual(events, ['roll', 'end', 'end', 'logos', 'announced'])
})

test('changing motion preference does not restart or duplicate the pending cha-ching cue', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  mockAnimation(t)
  const events = [], preference = fakePreference()
  const cancel = animateWinnerNumberCounter(fakeDisplay(), '42', fakeCounter(), {
    settling: true, motionQuery: preference, audio: recordAudio(events),
  })
  t.after(cancel)
  t.mock.timers.tick(200)
  preference.setMatches(true)
  assert.deepEqual(events, ['end'])
  t.mock.timers.tick(WINNER_NUMBER_CHA_CHING_DELAY_MS - 200)
  assert.deepEqual(events, ['end', 'logos'])
  t.mock.timers.tick(2000)
  assert.deepEqual(events, ['end', 'logos'])
})

test('preview readiness reports the current raw input only after both reels stop', (t) => {
  const animations = mockAnimation(t)
  const readiness = []
  const cancel = animateWinnerNumberCounter(fakeDisplay(), '42', fakeCounter(), {
    motionQuery: fakePreference(), onPreviewChange: (value) => readiness.push(value),
  })
  t.after(cancel)
  assert.deepEqual(readiness, [null])
  animations[0].complete()
  assert.deepEqual(readiness, [null])
  animations[1].complete()
  assert.deepEqual(readiness, [null, '42'])
  complete(animations)
  assert.deepEqual(readiness, [null, '42'])
})

test('cancelled previews cannot show a previous reaction after editing', (t) => {
  const animations = mockAnimation(t)
  const readiness = []
  const display = fakeDisplay(), counter = fakeCounter()
  const options = { motionQuery: fakePreference(), onPreviewChange: (value) => readiness.push(value) }
  const cancelOld = animateWinnerNumberCounter(display, '42', counter, options)
  cancelOld()
  const cancelNew = animateWinnerNumberCounter(display, '61', counter, options)
  t.after(cancelNew)
  complete(animations.slice(0, 2))
  assert.deepEqual(readiness, [null, null])
  complete(animations.slice(2))
  assert.deepEqual(readiness, [null, null, '61'])
})

test('reduced-motion preview readiness retains the reel stagger and never awards', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const readiness = [], onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(fakeDisplay(), '5', fakeCounter(), {
    motionQuery: fakePreference(true), onPreviewChange: (value) => readiness.push(value), onComplete,
  })
  t.after(cancel)
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS)
  t.mock.timers.tick(WINNER_NUMBER_REEL_DELAY_MS - 1)
  assert.deepEqual(readiness, [null, null])
  t.mock.timers.tick(1)
  assert.deepEqual(readiness, [null, null, '5'])
  assert.equal(onComplete.mock.callCount(), 0)
})

test('live motion changes clear a completed reaction until the refreshed preview finishes', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t), readiness = [], display = fakeDisplay()
  const preference = fakePreference()
  const cancel = animateWinnerNumberCounter(display, '42', fakeCounter(), {
    motionQuery: preference, onPreviewChange: value => readiness.push(value),
  })
  t.after(cancel)
  complete(animations)
  assert.deepEqual(readiness, [null, '42'])
  preference.setMatches(true)
  assert.equal(slotValue(display), null)
  assert.equal(display.placeholder.textContent, '40')
  assert.deepEqual(readiness, [null, '42', null])
  complete(animations)
  assert.deepEqual(readiness, [null, '42', null], 'Cancelled animation callbacks cannot restore readiness')
  t.mock.timers.tick(WINNER_NUMBER_REEL_DELAY_MS)
  assert.equal(slotValue(display), '42')
  assert.deepEqual(readiness, [null, '42', null, '42'])
})

test('empty rolling, malformed input, inactive entry and final logos never report numeric readiness', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t), readiness = []
  for (const [value, extra] of [['', {}], ['abc', {}], ['42', { active: false }], ['42', { settling: true }]]) {
    const cancel = animateWinnerNumberCounter(fakeDisplay(), value, fakeCounter(), {
      motionQuery: fakePreference(), onPreviewChange: (value) => readiness.push(value), ...extra,
    })
    complete(animations)
    t.mock.timers.tick(2000)
    cancel()
  }
  assert.ok(readiness.every(value => value === null))
})

test('the shared reel layout keeps numeric previews and a final Vizcom logo after the numeric cycles', () => {
  assert.equal(SYMBOLS.length, 31)
  assert.equal(SYMBOLS.slice(0, 30).join(''), '012345678901234567890123456789')
  for (let digit = 0; digit <= 9; digit += 1) assert.equal(SYMBOLS[20 + digit], String(digit))
  assert.equal(FINAL_SYMBOL, 'vizcom-crystal')
  assert.equal(SYMBOLS[FINAL_SYMBOL_ROW], FINAL_SYMBOL)
})

test('focused empty entry immediately spins numeric reels independently without ever confirming', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '', fakeCounter(), { motionQuery: fakePreference(), onComplete })
  t.after(cancel)
  assert.equal(animations.length, 2)
  assert.deepEqual(positions(display), [0, 2])
  assert.deepEqual(animations.map(animation => animation.properties.position), [10, 12])
  assert.equal(animations[0].properties.duration, WINNER_NUMBER_ROLL_DURATION_SECONDS)
  assert.ok(animations[1].properties.duration > animations[0].properties.duration)
  animations.forEach(assertNumericLoop)
  assert.equal(staticMode(display), 'false')
  assert.equal(display.placeholder.textContent, '')
  t.mock.timers.tick(60000)
  assert.equal(animations.length, 2)
  assert.equal(slotValue(display), null)
  assert.equal(onComplete.mock.callCount(), 0)
})

test('a single digit spins for 450 ms before previewing its padded zero and entered digit', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '5', fakeCounter(), { motionQuery: fakePreference(), onComplete })
  t.after(cancel)
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS - 1)
  assert.equal(animations.length, 2)
  assert.equal(slotValue(display), null)
  t.mock.timers.tick(1)
  assert.equal(animations.length, 4)
  const preview = animations.slice(2)
  assert.deepEqual(preview.map(animation => animation.properties.position), [20, 25])
  assert.deepEqual(preview.map(animation => animation.properties.delay), [0, 0])
  assert.deepEqual(preview.map(animation => animation.properties.duration), [
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS,
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS + WINNER_NUMBER_REEL_DELAY_MS / 1000,
  ])
  assert.deepEqual(animations.slice(0, 2).map(animation => animation.kill.mock.callCount()), [1, 1])
  complete(preview)
  assert.equal(slotValue(display), '05')
  t.mock.timers.tick(10000)
  assert.equal(onComplete.mock.callCount(), 0)
})

test('typing 3 hands rolling reels directly into a blurred preview, then stops each reel independently', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '3', fakeCounter(), {
    motionQuery: fakePreference(), onComplete,
  })
  t.after(cancel)
  assert.ok(motions(display).every(motion => motion > 0), 'Both reels start with visible motion')
  animations[0].update(7.2)
  animations[1].update(3.6)
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS - 1)
  assert.equal(animations.length, 2)
  t.mock.timers.tick(1)

  const preview = animations.slice(2)
  assert.ok(motions(display).every(motion => motion > 0), 'The debounce hand-off stays blurred before the first tween update')
  assert.deepEqual(preview.map(animation => animation.properties.delay), [0, 0], 'Neither reel pauses for a stagger delay')
  assert.deepEqual(preview.map(animation => animation.properties.duration), [
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS,
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS + WINNER_NUMBER_REEL_DELAY_MS / 1000,
  ])
  assert.deepEqual(animations.slice(0, 2).map(animation => animation.kill.mock.callCount()), [1, 1])

  preview[0].complete()
  assert.equal(motions(display)[0], 0, 'The first stopped reel is crisp')
  const previousRightPosition = positions(display)[1]
  preview[1].update(22.8)
  assert.ok(positions(display)[1] > previousRightPosition, 'The other reel keeps moving toward 3')
  assert.ok(motions(display)[1] > 0, 'The moving second reel stays blurred')
  assert.equal(slotValue(display), null)
  preview[1].complete()
  assert.deepEqual(motions(display), [0, 0], 'Both stopped digits are crisp')
  assert.equal(slotValue(display), '03')
  t.mock.timers.tick(10000)
  assert.equal(onComplete.mock.callCount(), 0)
})

test('every single digit from 1 to 9 previews with a leading zero after the debounce without awarding', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const onComplete = t.mock.fn()
  for (let digit = 1; digit <= 9; digit += 1) {
    const display = fakeDisplay()
    const start = animations.length
    const cancel = animateWinnerNumberCounter(display, String(digit), fakeCounter(), {
      motionQuery: fakePreference(), onComplete,
    })
    t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS)
    const preview = animations.slice(start + 2)
    assert.deepEqual(preview.map(animation => animation.properties.position), [20, 20 + digit])
    complete(preview)
    assert.equal(slotValue(display), `0${digit}`)
    t.mock.timers.tick(1000)
    cancel()
  }
  assert.equal(onComplete.mock.callCount(), 0)
})

test('two digits preview immediately with both reels blurred, staggered stops, and no debounce or award', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '42', fakeCounter([27.5, 13.25]), {
    motionQuery: fakePreference(), onComplete,
  })
  t.after(cancel)
  assert.equal(animations.length, 2, 'The digit preview starts synchronously without idle loops')
  assert.deepEqual(animations.map(animation => animation.from), [7.5, 3.25])
  assert.deepEqual(animations.map(animation => animation.properties.position), [24, 22])
  assert.ok(motions(display).every(motion => motion > 0), 'A direct numeric preview is blurred before GSAP updates')
  assert.deepEqual(animations.map(animation => animation.properties.delay), [0, 0])
  assert.deepEqual(animations.map(animation => animation.properties.duration), [
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS,
    WINNER_NUMBER_PREVIEW_DURATION_SECONDS + WINNER_NUMBER_REEL_DELAY_MS / 1000,
  ])
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS)
  assert.equal(animations.length, 2)
  animations[0].complete()
  assert.equal(motions(display)[0], 0)
  const previousRightPosition = positions(display)[1]
  animations[1].update(21.8)
  assert.ok(positions(display)[1] > previousRightPosition)
  assert.ok(motions(display)[1] > 0, 'The second reel is still moving while the first is crisp')
  assert.equal(slotValue(display), null)
  animations[1].complete()
  assert.deepEqual(motions(display), [0, 0])
  assert.equal(slotValue(display), '42')
  t.mock.timers.tick(10000)
  assert.equal(onComplete.mock.callCount(), 0)
})

test('typing a second digit cancels the first-digit debounce and starts the complete preview immediately', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter()
  const options = { motionQuery: fakePreference(), onComplete: t.mock.fn() }
  const cancelFirst = animateWinnerNumberCounter(display, '4', counter, options)
  t.mock.timers.tick(300)
  cancelFirst()
  const cancelFinal = animateWinnerNumberCounter(display, '42', counter, options)
  t.after(cancelFinal)
  assert.equal(animations.length, 4)
  assert.deepEqual(animations.slice(2).map(animation => animation.properties.position), [24, 22])
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS)
  assert.equal(animations.length, 4, 'The first-digit debounce must not fire after replacement')
  complete(animations.slice(2))
  assert.equal(slotValue(display), '42')
  t.mock.timers.tick(10000)
  assert.equal(options.onComplete.mock.callCount(), 0)
})

test('deleting back to one digit restores spinning for a new debounce and clearing keeps it spinning', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter()
  const options = { motionQuery: fakePreference(), onComplete: t.mock.fn() }
  const cancelFirst = animateWinnerNumberCounter(display, '42', counter, options)
  complete(animations)
  assert.equal(slotValue(display), '42')
  cancelFirst()
  const cancelDeleted = animateWinnerNumberCounter(display, '4', counter, options)
  assert.equal(slotValue(display), null)
  animations.slice(2).forEach(assertNumericLoop)
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS - 1)
  assert.equal(animations.length, 4)
  t.mock.timers.tick(1)
  complete(animations.slice(4))
  assert.equal(slotValue(display), '04')
  cancelDeleted()
  const cancelEmpty = animateWinnerNumberCounter(display, '', counter, options)
  t.after(cancelEmpty)
  animations.slice(6).forEach(assertNumericLoop)
  const count = animations.length
  t.mock.timers.tick(10000)
  assert.equal(animations.length, count)
  assert.equal(slotValue(display), null)
  assert.equal(options.onComplete.mock.callCount(), 0)
})

test('Enter bypasses the pending single-digit debounce and waits for both Vizcom logo reels and readable hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter()
  const onComplete = t.mock.fn()
  const options = { motionQuery: fakePreference(), onComplete }
  const cancelTyping = animateWinnerNumberCounter(display, '5', counter, options)
  t.mock.timers.tick(200)
  cancelTyping()
  const cancelFinal = animateWinnerNumberCounter(display, '5', counter, { ...options, active: false, settling: true })
  t.after(cancelFinal)
  const finals = animations.slice(2)
  assert.deepEqual(finals.map(animation => animation.properties.position), [FINAL_SYMBOL_ROW, FINAL_SYMBOL_ROW])
  assert.deepEqual(finals.map(animation => animation.properties.delay), [0, WINNER_NUMBER_REEL_DELAY_MS / 1000])
  assert.equal(finals[0].properties.duration, WINNER_NUMBER_SETTLE_DURATION_SECONDS)
  t.mock.timers.tick(WINNER_NUMBER_DEBOUNCE_MS)
  assert.equal(animations.length, 4)
  finals[1].complete()
  t.mock.timers.tick(1000)
  assert.equal(slotValue(display), null)
  assert.equal(onComplete.mock.callCount(), 0)
  finals[0].complete()
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS - 1)
  assert.equal(onComplete.mock.callCount(), 0)
  t.mock.timers.tick(1)
  assert.equal(onComplete.mock.callCount(), 1)
  finals.forEach(animation => animation.properties.onComplete())
  t.mock.timers.tick(2000)
  assert.equal(onComplete.mock.callCount(), 1)
})

test('all single-digit confirmations move forward to matching Vizcom logos from the current numeric glyphs', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  for (let digit = 1; digit <= 9; digit += 1) {
    const display = fakeDisplay()
    const start = animations.length
    const onComplete = t.mock.fn()
    const cancel = animateWinnerNumberCounter(display, String(digit), fakeCounter([42.4, 35.7]), {
      settling: true, motionQuery: fakePreference(), onComplete,
    })
    const finals = animations.slice(start)
    assert.ok(Math.abs(finals[0].from - 2.4) < 1e-9)
    assert.ok(Math.abs(finals[1].from - 5.7) < 1e-9)
    assert.deepEqual(finals.map(animation => animation.properties.position), [FINAL_SYMBOL_ROW, FINAL_SYMBOL_ROW])
    for (const animation of finals) {
      assert.ok(animation.properties.position > animation.from)
      assert.ok(animation.properties.position < SYMBOLS.length)
      animation.complete()
    }
    assert.deepEqual(positions(display).map(position => SYMBOLS[position]), [FINAL_SYMBOL, FINAL_SYMBOL])
    assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
    t.mock.timers.tick(WINNER_NUMBER_HOLD_MS)
    assert.equal(onComplete.mock.callCount(), 1)
    cancel()
  }
})

test('Enter replaces an already previewed two-digit number with Vizcom logos before completing', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter()
  const onComplete = t.mock.fn()
  const options = { motionQuery: fakePreference(), onComplete }
  const cancelPreview = animateWinnerNumberCounter(display, '42', counter, options)
  complete(animations)
  assert.equal(slotValue(display), '42')
  assert.equal(onComplete.mock.callCount(), 0)
  cancelPreview()

  const cancelFinal = animateWinnerNumberCounter(display, '42', counter, { ...options, settling: true })
  t.after(cancelFinal)
  const finals = animations.slice(2)
  assert.equal(slotValue(display), null)
  assert.deepEqual(finals.map(animation => animation.properties.position), [FINAL_SYMBOL_ROW, FINAL_SYMBOL_ROW])
  finals[0].complete()
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS)
  assert.equal(onComplete.mock.callCount(), 0)
  finals[1].complete()
  assert.deepEqual(positions(display).map(position => SYMBOLS[position]), [FINAL_SYMBOL, FINAL_SYMBOL])
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS - 1)
  assert.equal(onComplete.mock.callCount(), 0)
  t.mock.timers.tick(1)
  assert.equal(onComplete.mock.callCount(), 1)
})

test('editing during confirmation invalidates stale callbacks and immediately previews a new two-digit value', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter()
  const options = { motionQuery: fakePreference(), onComplete: t.mock.fn() }
  const cancelFirst = animateWinnerNumberCounter(display, '42', counter, { ...options, settling: true })
  animations[0].update(17.5)
  animations[1].update(21.25)
  cancelFirst()
  const cancelEdit = animateWinnerNumberCounter(display, '61', counter, options)
  t.after(cancelEdit)
  assert.deepEqual(positions(display), [7.5, 1.25])
  assert.deepEqual(animations.slice(2).map(animation => animation.properties.position), [26, 21])
  animations.slice(0, 2).forEach(animation => {
    animation.properties.onUpdate()
    animation.properties.onComplete()
  })
  assert.deepEqual(positions(display), [7.5, 1.25])
  complete(animations.slice(2))
  assert.equal(slotValue(display), '61')
  t.mock.timers.tick(10000)
  assert.equal(options.onComplete.mock.callCount(), 0)
})

test('unfocused entries are blank and refocusing an empty entry resumes numeric loops', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const counter = fakeCounter([18.25, 7.6])
  const preference = fakePreference()
  const options = { motionQuery: preference, onComplete: t.mock.fn() }
  const cancelHidden = animateWinnerNumberCounter(display, '42', counter, { ...options, active: false })
  assert.equal(staticMode(display), 'true')
  assert.equal(display.placeholder.textContent, '')
  assert.deepEqual(counter.reels.map(reel => reel.position), [18.25, 7.6])
  preference.setMatches(true)
  preference.setMatches(false)
  t.mock.timers.tick(10000)
  assert.equal(animations.length, 0)
  cancelHidden()
  const cancelFocused = animateWinnerNumberCounter(display, '', counter, options)
  t.after(cancelFocused)
  assert.ok(Math.abs(animations[0].from - 8.25) < 1e-9)
  assert.ok(Math.abs(animations[1].from - 7.6) < 1e-9)
  animations.forEach(assertNumericLoop)
  t.mock.timers.tick(10000)
  assert.equal(options.onComplete.mock.callCount(), 0)
})

test('canceling a finished confirmation before its hold ends prevents the delayed award', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const preference = fakePreference()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '42', fakeCounter(), { settling: true, motionQuery: preference, onComplete })
  complete(animations)
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  t.mock.timers.tick(200)
  cancel()
  display.setAttribute('data-slot-value', '99')
  preference.setMatches(true)
  preference.setMatches(false)
  animations.forEach(animation => animation.properties.onComplete())
  t.mock.timers.tick(2000)
  assert.equal(onComplete.mock.callCount(), 0)
  assert.equal(slotValue(display), '99')
  assert.equal(animations.length, 2)
})

test('reduced-motion empty entry uses 00 and live preference changes never confirm', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const preference = fakePreference(true)
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '', fakeCounter(), { motionQuery: preference, onComplete })
  t.after(cancel)
  assert.equal(staticMode(display), 'true')
  assert.equal(display.placeholder.textContent, '00')
  assert.equal(animations.length, 0)
  preference.setMatches(false)
  animations.forEach(assertNumericLoop)
  preference.setMatches(true)
  assert.equal(display.placeholder.textContent, '00')
  assert.deepEqual(animations.map(animation => animation.kill.mock.callCount()), [1, 1])
  t.mock.timers.tick(10000)
  assert.equal(slotValue(display), null)
  assert.equal(onComplete.mock.callCount(), 0)
})

test('reduced-motion single digits debounce but two digits preview immediately, preserving the reel stagger', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  for (const [raw, wait, first, final] of [['5', 450, '00', '05'], ['42', 0, '40', '42'], ['00', 0, '00', '00']]) {
    const display = fakeDisplay()
    const onComplete = t.mock.fn()
    const cancel = animateWinnerNumberCounter(display, raw, fakeCounter(), { motionQuery: fakePreference(true), onComplete })
    if (wait) {
      assert.equal(display.placeholder.textContent, '00')
      t.mock.timers.tick(wait - 1)
      assert.equal(display.placeholder.textContent, '00')
      t.mock.timers.tick(1)
    }
    assert.equal(display.placeholder.textContent, first)
    assert.equal(slotValue(display), null)
    t.mock.timers.tick(WINNER_NUMBER_REEL_DELAY_MS - 1)
    assert.equal(display.placeholder.textContent, first)
    t.mock.timers.tick(1)
    assert.equal(display.placeholder.textContent, final)
    assert.equal(slotValue(display), final)
    t.mock.timers.tick(10000)
    assert.equal(onComplete.mock.callCount(), 0)
    cancel()
  }
  assert.equal(animations.length, 0)
})

test('reduced-motion Enter places both reels on Vizcom logos without tweening before the readable hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const preference = fakePreference(true)
  const counter = fakeCounter()
  const onComplete = t.mock.fn()
  const cancelTyping = animateWinnerNumberCounter(display, '5', counter, { motionQuery: preference, onComplete })
  t.mock.timers.tick(100)
  cancelTyping()
  const cancelFinal = animateWinnerNumberCounter(display, '5', counter, {
    settling: true, active: false, motionQuery: preference, onComplete,
  })
  t.after(cancelFinal)
  assert.equal(staticMode(display), 'false')
  assert.equal(display.placeholder.textContent, '')
  assert.deepEqual(positions(display).map(position => SYMBOLS[position]), [FINAL_SYMBOL, FINAL_SYMBOL])
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS - 1)
  assert.equal(onComplete.mock.callCount(), 0)
  preference.setMatches(false)
  t.mock.timers.tick(1)
  assert.equal(onComplete.mock.callCount(), 1)
  t.mock.timers.tick(2000)
  assert.equal(onComplete.mock.callCount(), 1)
  assert.equal(animations.length, 0)
})

test('enabling reduced motion during confirmation invalidates old reel callbacks and completes once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const display = fakeDisplay()
  const preference = fakePreference()
  const onComplete = t.mock.fn()
  const cancel = animateWinnerNumberCounter(display, '47', fakeCounter(), { settling: true, motionQuery: preference, onComplete })
  t.after(cancel)
  animations[0].complete()
  assert.equal(slotValue(display), null)
  preference.setMatches(true)
  assert.equal(staticMode(display), 'false')
  assert.equal(display.placeholder.textContent, '')
  assert.deepEqual(positions(display).map(position => SYMBOLS[position]), [FINAL_SYMBOL, FINAL_SYMBOL])
  assert.equal(slotValue(display), FINAL_SYMBOL.repeat(2))
  animations.forEach(animation => animation.properties.onComplete())
  t.mock.timers.tick(WINNER_NUMBER_HOLD_MS)
  assert.equal(onComplete.mock.callCount(), 1)
  t.mock.timers.tick(2000)
  assert.equal(onComplete.mock.callCount(), 1)
})

test('empty confirmation, malformed values, or incomplete reel DOM never confirm', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const animations = mockAnimation(t)
  const onComplete = t.mock.fn()
  for (const value of ['', 'abc', '-2', '1.5', '100', 'Infinity']) {
    const display = fakeDisplay()
    const cancel = animateWinnerNumberCounter(display, value, fakeCounter(), { settling: true, motionQuery: fakePreference(), onComplete })
    t.after(cancel)
    assert.equal(staticMode(display), 'true')
    assert.equal(display.placeholder.textContent, value ? '00' : '')
    assert.equal(slotValue(display), null)
  }
  for (const count of [0, 1, 3]) {
    const display = fakeDisplay(count)
    const cancel = animateWinnerNumberCounter(display, '42', fakeCounter(), { settling: true, motionQuery: fakePreference(), onComplete })
    t.after(cancel)
    assert.equal(display.placeholder.textContent, '')
  }
  t.mock.timers.tick(2000)
  assert.equal(animations.length, 0)
  assert.equal(onComplete.mock.callCount(), 0)
})
