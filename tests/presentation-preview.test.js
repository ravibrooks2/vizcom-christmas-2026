import test from 'node:test'
import assert from 'node:assert/strict'
import { contestants } from '../src/data/contestants.js'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, getDrawView, validateWinner } from '../src/features/draw/model/drawState.js'
import { createDrawSession, drawSessionReducer } from '../src/features/draw/model/drawSession.js'
import { createPreviewWinners } from '../src/features/test-mode/model/previewWinners.js'

const active = (session) => session.preview ?? session.live
const dispatch = (session, type, payload = {}) => drawSessionReducer(session, { type, ...payload })
const currentSlide = (session) => slides[active(session).slideIndex]
const startPreview = (session = createDrawSession(), random = () => 0.25) => dispatch(session, 'START_PREVIEW', { winners: createPreviewWinners(random) })
function advanceTo(session, predicate, choices = {}) {
  for (let step = 0; step < 200; step += 1) {
    const state = active(session)
    if (predicate(state)) return session
    assert.equal(state.dialog, null, 'Do not skip unannounced winners')
    let next
    if (state.holdingMode) next = dispatch(session, 'RESUME')
    else if (currentSlide(session).type === 'decision') next = dispatch(session, 'COMMIT_DECISION', { choice: choices[currentSlide(session).prizeId] ?? 'keep' })
    else if (state.winnerEntryPending) next = dispatch(session, 'COMPLETE_WINNER_ENTRY', { expectedTransition: state.winnerEntryPending })
    else if (state.winnerDockPending) next = dispatch(session, 'COMPLETE_WINNER_DOCK', { expectedTransition: state.winnerDockPending })
    else next = dispatch(session, 'NEXT')
    assert.notEqual(active(next), state, `Stopped on ${currentSlide(session).id}`)
    session = next
  }
  assert.fail('Requested preview position was not reached')
}
function announce(session, number) {
  assert.ok(active(session).dialog)
  session = dispatch(session, 'CHANGE_INPUT', { value: number })
  assert.equal(getDrawView(active(session)).validation.ok, true)
  return dispatch(session, 'ANNOUNCE_WINNER')
}
const unused = (session) => Object.keys(contestants).find((number) => !Object.values(active(session).winners).includes(number))
const riskPreview = (session = startPreview()) => advanceTo(session, (state) => state.dialog === 'redraw-delonghi-coffee', { 'delonghi-coffee': 'enter' })
function lockedPreview() {
  let session = riskPreview()
  session = announce(session, unused(session))
  session = advanceTo(session, (state) => slides[state.slideIndex].type === 'choices')
  return dispatch(session, 'LOCK_CHOICES')
}

test('preview seeds distinct valid original candidates for all seven prizes including the $450 prize', () => {
  const first = createPreviewWinners(() => 0)
  const second = createPreviewWinners(() => 0.999999)
  assert.deepEqual(Object.keys(first), prizes.map(({ id }) => id))
  assert.equal(prizes.at(-1).value, 450)
  for (const winners of [first, second]) {
    assert.equal(new Set(Object.values(winners)).size, prizes.length)
    for (const number of Object.values(winners)) assert.ok(Object.hasOwn(contestants, number))
  }
  assert.notDeepEqual(first, second)
})

test('preview preserves the saved live draw and begins with uncommitted original history', () => {
  const session = createDrawSession({ winners: { amazon: '01' } })
  const preview = startPreview(session)
  assert.equal(preview.live, session.live)
  assert.deepEqual(preview.live.winners, { amazon: '01' })
  const state = preview.preview
  assert.equal(state.slideIndex, 0)
  assert.equal(currentSlide(preview).id, 'christmas-celebration')
  assert.equal(state.beat, 0)
  assert.equal(state.finale.locked, false)
  assert.deepEqual(state.finale.originalWinners, state.winners)
  assert.deepEqual(state.finale.decisions, {})
  assert.deepEqual(state.finale.selections, {})
  assert.deepEqual(state.finale.replacements, {})
  assert.equal(state.finale.grandWinner, null)
})

test('preview candidates still require decisions and can reach contenders without original number entry', () => {
  let session = startPreview()
  const seen = new Set()
  for (let step = 0; step < 100 && currentSlide(session).type !== 'choices'; step += 1) {
    const state = active(session)
    assert.equal(state.dialog, null)
    assert.equal(state.winnerEntryPending, null)
    if (currentSlide(session).type === 'prize') {
      seen.add(currentSlide(session).id)
      assert.equal(state.beat, 3)
      assert.equal(getDrawView(state).winnerStatus, 'pending')
    }
    session = currentSlide(session).type === 'decision'
      ? dispatch(session, 'COMMIT_DECISION', { choice: 'keep' }) : dispatch(session, 'NEXT')
  }
  assert.equal(currentSlide(session).type, 'choices')
  assert.deepEqual([...seen], prizes.map(({ id }) => id))
  assert.equal(Object.keys(active(session).finale.decisions).length, prizes.length)
  assert.equal(active(session).finale.locked, false)
  assert.equal(getDrawView(active(session)).isComplete, false)
})

test('preview supports immediate redraw eligibility, automatic keep and the risk-only Grand Prize draw', () => {
  let session = riskPreview()
  const originals = { ...active(session).winners }
  const coffeeWinner = originals['delonghi-coffee']
  const replacement = unused(session)
  assert.equal(active(session).finale.locked, false)
  assert.equal(validateWinner(currentSlide(session), coffeeWinner, active(session)).ok, false)
  session = announce(session, replacement)
  assert.equal(getDrawView(active(session)).winnerStatus, 'keep')
  session = advanceTo(session, (state) => slides[state.slideIndex].type === 'choices')
  session = dispatch(session, 'LOCK_CHOICES')
  session = advanceTo(session, (state) => state.dialog === 'finale-grand')
  assert.equal(validateWinner(currentSlide(session), replacement, active(session)).ok, false)
  assert.equal(validateWinner(currentSlide(session), originals.amazon, active(session)).ok, false)
  session = announce(session, coffeeWinner)
  session = advanceTo(session, (state) => slides[state.slideIndex].type === 'results')
  assert.equal(getDrawView(active(session)).isComplete, true)
  assert.deepEqual(active(session).winners, originals)
  assert.deepEqual(active(session).finale.replacements, { 'delonghi-coffee': replacement })
  assert.equal(active(session).finale.grandWinner, coffeeWinner)
  assert.deepEqual(session.live, createDrawState())
})

test('preview Next confirms the completed board and returns to the untouched saved draw', () => {
  const initial = createDrawSession({ winners: { amazon: '01' } })
  const live = initial.live
  const snapshot = structuredClone(live)
  let session = advanceTo(startPreview(initial), (state) => slides[state.slideIndex].type === 'choices')
  assert.equal(active(session).finale.locked, false)
  session = dispatch(session, 'NEXT')
  assert.equal(currentSlide(session).id, 'finale-results', 'A preview with no RISK IT entrants skips the Grand Prize draw')
  assert.equal(active(session).beat, 0)
  assert.equal(active(session).finale.locked, true)
  assert.equal(session.live, live)
  assert.deepEqual(session.live, snapshot)
  session = dispatch(session, 'STOP_PREVIEW')
  assert.equal(active(session), live)
  assert.deepEqual(active(session), snapshot)
})

test('preview decisions and reset preserve live presentation position and unfinished number entry', () => {
  let session = advanceTo(createDrawSession(), (state) => Boolean(state.dialog))
  session = dispatch(session, 'CHANGE_INPUT', { value: '09' })
  const live = session.live
  const snapshot = structuredClone(live)
  session = startPreview(session)
  session = dispatch(session, 'END')
  session = dispatch(session, 'TOGGLE_CHOICE', { prizeId: 'amazon' })
  session = dispatch(session, 'LOCK_CHOICES')
  session = dispatch(session, 'RESET')
  assert.deepEqual(session.preview, createDrawState())
  assert.equal(session.live, live)
  assert.deepEqual(session.live, snapshot)
  session = dispatch(session, 'STOP_PREVIEW')
  assert.equal(session.preview, null)
  assert.equal(active(session), live)
  assert.equal(active(session).dialog, 'amazon')
  assert.equal(active(session).input, '09')
})

test('the thank-you teaser opens directly in preview without changing the saved draw', () => {
  let session = riskPreview()
  session = announce(session, unused(session))
  session = advanceTo(session, (state) => slides[state.slideIndex].id === 'intermission' && state.beat === 2)
  const live = session.live
  const liveSnapshot = structuredClone(live)
  const reviewed = active(session)
  assert.equal(reviewed.finale.locked, false, 'The encore happens before final contender confirmation')
  session = dispatch(session, 'NEXT')
  const teaser = active(session)
  assert.equal(currentSlide(session).id, 'special-thanks')
  assert.equal(teaser.beat, 0)
  assert.equal(teaser.holdingMode, null)
  assert.equal(teaser.winners, reviewed.winners)
  assert.equal(teaser.finale, reviewed.finale)
  assert.equal(session.live, live)
  assert.deepEqual(session.live, liveSnapshot)
  for (const id of ['russell-video', 'john-prize-winners']) {
    session = dispatch(session, 'NEXT')
    assert.equal(currentSlide(session).id, id)
    assert.equal(active(session).holdingMode, null)
    assert.equal(active(session).beat, 0)
    assert.equal(active(session).winners, reviewed.winners)
    assert.equal(active(session).finale, reviewed.finale)
    assert.equal(session.live, live)
  }
  session = dispatch(session, 'STOP_PREVIEW')
  assert.equal(session.preview, null)
  assert.equal(active(session), live)
  assert.deepEqual(active(session), liveSnapshot)
})

test('restarting preview clears later awards and rejects an obsolete Grand Prize animation completion', () => {
  let session = lockedPreview()
  session = advanceTo(session, (state) => state.dialog === 'finale-grand')
  session = dispatch(session, 'CHANGE_INPUT', { value: active(session).winners['delonghi-coffee'] })
  session = dispatch(session, 'START_WINNER_REVEAL')
  const reveal = active(session).winnerReveal
  const live = session.live
  const winners = { ...active(session).winners }
  assert.ok(reveal)
  session = startPreview(session, () => 0.75)
  assert.equal(session.live, live)
  assert.notDeepEqual(active(session).winners, winners)
  assert.equal(currentSlide(session).id, 'christmas-celebration')
  for (const field of ['dialog', 'winnerEntryPending', 'winnerDockPending', 'winnerReveal', 'freshWinnerReveal']) assert.equal(active(session)[field], null)
  assert.deepEqual(active(session).finale.decisions, {})
  assert.deepEqual(active(session).finale.replacements, {})
  assert.equal(active(session).finale.grandWinner, null)
  const restarted = active(session)
  session = dispatch(session, 'ANNOUNCE_WINNER', { expectedReveal: reveal })
  assert.equal(active(session), restarted)
})
