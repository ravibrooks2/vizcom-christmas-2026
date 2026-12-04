import test from 'node:test'
import assert from 'node:assert/strict'
import { createDecisionAudioPlayback } from '../src/features/finale/model/decisionAudio.js'
import { createDrawState } from '../src/features/draw/model/drawState.js'
import { decisionViewFor } from '../src/features/finale/model/winnerDecision.js'
import { announceEntry, currentSlide, dispatch, onSlide, openEntry, originals } from './helpers/flowFixtures.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'

function fixture() {
  const events = []
  const audio = Object.fromEntries(['startCountdown', 'takePrize', 'riskPrize', 'rewindPrize', 'timeoutPrize', 'stop', 'pause', 'resume']
    .map(method => [method, (identity) => events.push(identity === undefined ? method : `${method}:${identity}`)]))
  const playback = createDecisionAudioPlayback(audio)
  const sync = (state, active = true) => playback.sync({ state, slide: currentSlide(state), active })
  return { events, playback, sync }
}

const winner = () => announceEntry(openEntry(createDrawState(), 'amazon', '42'))
const tick = (state, elapsedMs) => dispatch(state, 'TICK_DECISION_TIMER', {
  elapsedMs, expectedTimer: state.decisionRounds.amazon.token,
})
const decisionScreen = () => tick(winner(), 7000)

test('countdown music starts on the winner portrait and stays uninterrupted through ticks and its decision screen', () => {
  const { events, sync } = fixture()
  const portrait = winner()
  const first = sync(portrait)
  assert.equal(first.phase, 'countdown')
  assert.equal(first.identity, 'amazon:42')
  sync(tick(portrait, 250))
  const decision = tick(portrait, 7000)
  assert.equal(currentSlide(decision).type, 'decision')
  sync(decision)
  sync(tick(decision, 250))
  assert.deepEqual(events, ['startCountdown:amazon:42'])
})

for (const [choice, method] of [['keep', 'takePrize'], ['enter', 'riskPrize']]) {
  test(`${choice} immediately replaces the countdown once and does not replay when revisiting its outcome`, () => {
    const { events, sync } = fixture()
    const deciding = decisionScreen()
    sync(deciding)
    const selected = dispatch(deciding, 'SELECT_DECISION', { choice })
    sync(selected)
    assert.deepEqual(events, ['startCountdown:amazon:42'], 'Highlighting alone is not a committed decision')
    const committed = dispatch(selected, 'COMMIT_DECISION', { choice })
    assert.equal(currentSlide(committed).type, 'outcome')
    const cue = sync(committed)
    assert.equal(cue.phase, choice)
    sync(committed)
    assert.deepEqual(events, ['startCountdown:amazon:42', `${method}:amazon:42`])
    const home = dispatch(committed, 'HOME')
    sync(home)
    sync(onSlide(home, 'outcome-amazon', 0))
    assert.deepEqual(events, ['startCountdown:amazon:42', `${method}:amazon:42`, 'stop'])
  })
}

test('a choice-screen timeout starts the combined fail-horn and rewind cue once through the redraw transition', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const expired = tick(deciding, 23000)
  assert.equal(currentSlide(expired).id, 'redraw-amazon')
  assert.equal(decisionViewFor(expired, currentSlide(expired)), null)
  const cue = sync(expired)
  assert.equal(cue.phase, 'rewind')
  assert.equal(cue.choice, 'forfeit')
  assert.equal(sync(expired), cue)
  assert.equal(sync(dispatch(expired, 'AUTO_REVEAL', { slideId: 'redraw-amazon', beat: expired.beat })), cue)
  sync(dispatch(expired, 'TOGGLE_HOLDING'))
  sync(expired)
  sync(expired, false)
  sync(expired)
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'timeoutPrize:amazon:42', 'pause', 'resume', 'pause', 'resume',
  ])
})

test('an unusually late portrait timeout skips the choice screen and starts the combined timeout cue once', () => {
  const { events, sync } = fixture()
  const portrait = winner()
  sync(portrait)
  const expired = tick(portrait, 30000)
  assert.equal(currentSlide(expired).id, 'redraw-amazon')
  sync(expired)
  sync(expired)
  assert.deepEqual(events, ['startCountdown:amazon:42', 'timeoutPrize:amazon:42'])
})

test('saved completed choices and timeout redraws are silent on initial load', () => {
  for (const choice of ['keep', 'enter', 'forfeit']) {
    const { events, sync } = fixture()
    const deciding = decisionScreen()
    const completed = choice === 'forfeit' ? tick(deciding, 23000)
      : dispatch(deciding, 'COMMIT_DECISION', { choice })
    sync(completed)
    sync(completed)
    assert.deepEqual(events, [], `${choice} is historical when there was no observed live decision`)
  }
})

test('holding and hidden-tab pauses keep the same countdown position and resume once', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const held = dispatch(deciding, 'TOGGLE_HOLDING')
  sync(held)
  sync(held)
  sync(dispatch(held, 'RESUME'))
  sync(deciding, false)
  sync(deciding, false)
  sync(deciding)
  assert.deepEqual(events, ['startCountdown:amazon:42', 'pause', 'resume', 'pause', 'resume'])
})

test('outcome music pauses and resumes without replaying the committed choice', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const committed = dispatch(deciding, 'COMMIT_DECISION', { choice: 'enter' })
  sync(committed)
  sync(dispatch(committed, 'TOGGLE_HOLDING'))
  sync(committed)
  assert.deepEqual(events, ['startCountdown:amazon:42', 'riskPrize:amazon:42', 'pause', 'resume'])
})

test('navigation away and a stopped timer stop only an owned countdown', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(createDrawState())
  sync(deciding)
  sync(dispatch(deciding, 'PAUSE_DECISION_TIMER'))
  sync(deciding)
  sync(dispatch(deciding, 'HOME'))
  sync(createDrawState())
  assert.deepEqual(events, ['startCountdown:amazon:42', 'stop', 'startCountdown:amazon:42', 'stop'])
})

test('entry effects can take over without a later parent sync stopping the new number sound', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const editing = openEntry(onSlide(deciding, 'amazon', 3), 'amazon', '43', 3)
  sync(editing)
  sync(editing)
  assert.deepEqual(events, ['startCountdown:amazon:42'])
  assert.equal(sync(editing), null)
})

test('a commit observed while hidden does not queue a stale reward for the next visible interaction', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const committed = dispatch(deciding, 'COMMIT_DECISION', { choice: 'keep' })
  sync(committed, false)
  sync(committed)
  assert.deepEqual(events, ['startCountdown:amazon:42', 'stop'])
})

function replacementWinner(choice = 'enter') {
  const deciding = decisionScreen()
  const returned = choice === 'forfeit' ? tick(deciding, 23000)
    : dispatch(dispatch(deciding, 'COMMIT_DECISION', { choice }), 'NEXT')
  const entry = openEntry(returned, 'redraw-amazon', '12')
  return { entry, awarded: announceEntry(entry) }
}

for (const choice of ['enter', 'forfeit']) {
  test(`a fresh ${choice} redraw winner receives jackpot once and retains it on the completed award slide`, () => {
    const { events, sync } = fixture()
    const { entry, awarded } = replacementWinner(choice)
    sync(entry)
    const cue = sync(awarded)
    assert.equal(cue.phase, 'redraw')
    assert.equal(cue.identity, 'redraw-amazon:12')
    assert.equal(cue.number, '12')
    assert.equal(cue.slideId, 'redraw-amazon')
    assert.equal(sync(awarded), cue)
    assert.equal(sync({ ...awarded, freshWinnerReveal: { ...awarded.freshWinnerReveal } }), cue)
    assert.equal(sync({ ...awarded, message: 'Unrelated update' }), cue)
    assert.deepEqual(events, ['takePrize:redraw-amazon:12'])
  })
}

test('redraw jackpot pauses and resumes in place and stops when leaving without replaying on Back', () => {
  const { events, sync } = fixture()
  const { entry, awarded } = replacementWinner()
  sync(entry)
  sync(awarded)
  sync(dispatch(awarded, 'TOGGLE_HOLDING'))
  sync(awarded)
  sync(awarded, false)
  sync(awarded)
  const away = dispatch(awarded, 'NEXT')
  sync(away)
  const back = dispatch(away, 'BACK')
  assert.equal(currentSlide(back).id, 'redraw-amazon')
  sync(back)
  assert.deepEqual(events, ['takePrize:redraw-amazon:12', 'pause', 'resume', 'pause', 'resume', 'stop'])
})

test('restored redraw winners and fresh markers with a mismatched number do not start jackpot', () => {
  const { awarded } = replacementWinner()
  const restored = onSlide(createDrawState(JSON.parse(JSON.stringify(awarded))), 'redraw-amazon', 3)
  assert.equal(restored.freshWinnerReveal, null)
  for (const state of [
    restored,
    { ...awarded, freshWinnerReveal: { slideId: 'redraw-amazon', number: '13' } },
    { ...awarded, freshWinnerReveal: { slideId: 'redraw-rm-williams', number: '12' } },
    { ...awarded, beat: 2 },
    { ...awarded, dialog: 'redraw-amazon' },
    { ...awarded, winnerEntryPending: { slideId: 'redraw-amazon' } },
    { ...awarded, winnerReveal: { slideId: 'redraw-amazon', number: '12' } },
  ]) {
    const { events, sync } = fixture()
    assert.equal(sync(state), null)
    assert.deepEqual(events, [])
  }
})

test('a redraw award observed while hidden does not defer a stale jackpot until visibility returns', () => {
  const { events, sync } = fixture()
  const { entry, awarded } = replacementWinner()
  sync(entry)
  sync(awarded, false)
  sync(awarded)
  assert.deepEqual(events, [])
})

test('an original winner marker never starts the redraw jackpot', () => {
  const { events, sync } = fixture()
  sync(winner())
  assert.deepEqual(events, ['startCountdown:amazon:42'])
})

test('a fresh Grand Prize award does not pick up the redraw-only jackpot cue', () => {
  const reviewed = createDrawState(confirmedSavedDraw(originals, { amazon: '01' }, {
    replacements: { amazon: '12' },
  }))
  const locked = dispatch(reviewed, 'LOCK_CHOICES')
  assert.equal(locked.finale.locked, true)
  const entry = openEntry(locked, 'finale-grand', '01')
  const awarded = announceEntry(entry)
  const { events, sync } = fixture()
  sync(entry)
  assert.equal(sync(awarded), null)
  assert.deepEqual(events, [])
})

test('Risk It starts rewind only when entering its pending redraw and preserves it until number entry takes over', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const committed = dispatch(deciding, 'COMMIT_DECISION', { choice: 'enter' })
  sync(committed)
  sync(committed)
  assert.deepEqual(events, ['startCountdown:amazon:42', 'riskPrize:amazon:42'])

  const pending = dispatch(committed, 'NEXT')
  assert.equal(currentSlide(pending).id, 'redraw-amazon')
  assert.equal(pending.finale.replacements.amazon, undefined)
  const cue = sync(pending)
  assert.equal(cue.phase, 'rewind')
  assert.equal(cue.choice, 'enter')
  assert.equal(cue.identity, 'amazon:42')
  assert.equal(sync({ ...pending }), cue)
  assert.equal(sync(dispatch(pending, 'AUTO_REVEAL', { slideId: 'redraw-amazon', beat: pending.beat })), cue)
  sync(dispatch(pending, 'TOGGLE_HOLDING'))
  sync(pending)
  sync(pending, false)
  sync(pending)
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'riskPrize:amazon:42', 'rewindPrize:amazon:42',
    'pause', 'resume', 'pause', 'resume',
  ])

  const docking = dispatch(pending, 'NEXT')
  assert.ok(docking.winnerEntryPending)
  assert.equal(sync(docking), null)
  const entry = openEntry(pending, 'redraw-amazon', '12')
  assert.equal(sync(entry), null)
  const awarded = announceEntry(entry)
  assert.equal(sync(awarded).phase, 'redraw')
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'riskPrize:amazon:42', 'rewindPrize:amazon:42',
    'pause', 'resume', 'pause', 'resume', 'takePrize:redraw-amazon:12',
  ], 'Parent entry cleanup must not stop the child draw sound or block the replacement jackpot')
})

test('historical Risk It outcomes and pending redraws do not start rewind on loading or navigation', () => {
  const deciding = decisionScreen()
  const committed = dispatch(deciding, 'COMMIT_DECISION', { choice: 'enter' })
  const pending = dispatch(committed, 'NEXT')
  const restored = onSlide(createDrawState(JSON.parse(JSON.stringify(pending))), 'redraw-amazon', 2)
  for (const first of [restored, committed]) {
    const { events, sync } = fixture()
    sync(first)
    sync(onSlide(first, 'redraw-amazon', 2))
    assert.deepEqual(events, [])
  }

  const { events, sync } = fixture()
  sync(deciding)
  sync(committed)
  sync(pending)
  const previous = dispatch(pending, 'BACK')
  assert.equal(currentSlide(previous).id, 'outcome-amazon')
  sync(previous)
  sync(dispatch(previous, 'NEXT'))
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'riskPrize:amazon:42', 'rewindPrize:amazon:42', 'stop',
  ])
})

test('an already awarded replacement receives jackpot without replaying the Risk It rewind', () => {
  const { events, sync } = fixture()
  const deciding = decisionScreen()
  sync(deciding)
  const committed = dispatch(deciding, 'COMMIT_DECISION', { choice: 'enter' })
  sync(committed)
  const pending = dispatch(committed, 'NEXT')
  const awarded = announceEntry(openEntry(pending, 'redraw-amazon', '12'))
  sync(awarded)
  sync(awarded)
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'riskPrize:amazon:42', 'takePrize:redraw-amazon:12',
  ])
  const away = dispatch(awarded, 'NEXT')
  sync(away)
  sync(dispatch(away, 'BACK'))
  assert.deepEqual(events, [
    'startCountdown:amazon:42', 'riskPrize:amazon:42', 'takePrize:redraw-amazon:12', 'stop',
  ])
})
