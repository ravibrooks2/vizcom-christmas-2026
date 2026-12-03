import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { redrawCopy } from '../src/data/presentationCopy.js'
import { createDrawState, getDrawView, slideEnabled, validateWinner } from '../src/features/draw/model/drawState.js'
import { prizePresentationFor } from '../src/features/draw/model/prizePresentation.js'
import { dispatch, onSlide, originals, openEntry, announceEntry } from './helpers/flowFixtures.js'

function pendingDecision(prizeId) {
  return dispatch(onSlide(createDrawState({ winners: originals }), prizeId, 3), 'NEXT')
}

function timedOutPrize(prizeId) {
  const state = pendingDecision(prizeId)
  return dispatch(state, 'TICK_DECISION_TIMER', {
    expectedTimer: state.decisionRounds[prizeId].token, elapsedMs: 30_000,
  })
}

test('all seven timed-out draws reuse the original prize presentation without mutating round data', () => {
  for (const original of prizes) {
    const state = timedOutPrize(original.id)
    const saved = JSON.stringify(state)
    const round = slides[state.slideIndex]
    const { slide } = getDrawView(state)
    assert.equal(slide.id, `redraw-${original.id}`)
    assert.equal(slide.redrawOf, original.id)
    assert.equal(slide.useOriginalPresentation, true)
    for (const field of ['intro', 'heading', 'caption', 'image', 'number', 'name', 'value', 'theme', 'label']) {
      assert.deepEqual(slide[field], original[field], `${original.id}: ${field}`)
    }
    assert.equal(round.intro, redrawCopy.intro, 'The reducer round retains its original redraw data')
    assert.equal(round.useOriginalPresentation, undefined)
    assert.equal(JSON.stringify(state), saved, 'Presentation selection does not change draw state')
  }
})

test('timed-out redraws keep replacement eligibility, instant award, and no Grand Prize entry for every prize', () => {
  const following = ['rm-williams', 'mandoon-estate', 'coles-myer', 'the-iconic', 'barbaro-butchers', 'delonghi-coffee', 'intermission']
  prizes.forEach(({ id }, index) => {
    const state = timedOutPrize(id)
    const { slide } = getDrawView(state)
    assert.equal(validateWinner(slide, originals[id], state).ok, false, 'The original contestant is ineligible')
    assert.equal(validateWinner(slide, '21', state).ok, true)
    const awarded = announceEntry(openEntry(state, slide.id, '21'))
    const view = getDrawView(awarded)
    assert.equal(view.slide.useOriginalPresentation, true)
    assert.equal(view.winner, '21')
    assert.equal(view.winnerStatus, 'keep')
    assert.equal(view.winnerSpotlight, false)
    assert.equal(awarded.winnerDockPending, null)
    assert.equal(awarded.finale.replacements[id], '21')
    assert.equal(awarded.winners[id], originals[id])
    assert.deepEqual(awarded.finale.decisions[id], { number: originals[id], choice: 'forfeit' })
    assert.deepEqual(view.entries, [])
    assert.deepEqual(awarded.finale.selections, {})
    assert.equal(slideEnabled(slides.find((item) => item.id === `decision-${id}`), awarded), false)
    const continued = dispatch(awarded, 'NEXT')
    assert.equal(slides[continued.slideIndex].id, following[index])
    assert.equal(continued.finale, awarded.finale)
  })
})

test('risked-prize redraws retain their existing redraw presentation for all seven prizes', () => {
  for (const { id } of prizes) {
    const committed = dispatch(pendingDecision(id), 'COMMIT_DECISION', { choice: 'enter' })
    const state = dispatch(committed, 'NEXT')
    const round = slides[state.slideIndex]
    const { slide } = getDrawView(state)
    assert.equal(slide, round)
    assert.equal(slide.id, `redraw-${id}`)
    assert.equal(slide.useOriginalPresentation, undefined)
    assert.equal(slide.intro, redrawCopy.intro)
    assert.deepEqual(slide.heading, redrawCopy.heading)
    assert.equal(slide.caption, redrawCopy.caption)
    assert.deepEqual(getDrawView(state).entries, [{ prizeId: id, number: originals[id] }])
  }
})

test('original, unconfirmed, stale and unknown rounds do not select the timeout presentation', () => {
  const state = timedOutPrize('amazon')
  const redraw = slides.find(({ id }) => id === 'redraw-amazon')
  assert.equal(prizePresentationFor(prizes[0], state), prizes[0])
  assert.equal(prizePresentationFor(redraw, createDrawState({ winners: originals })), redraw)
  assert.equal(prizePresentationFor(redraw, { ...state, winners: { ...state.winners, amazon: '21' } }), redraw)
  const unknown = { ...redraw, id: 'redraw-unknown', redrawOf: 'unknown' }
  assert.equal(prizePresentationFor(unknown, state), unknown)
  assert.equal(prizePresentationFor(null, state), null)
  assert.equal(prizePresentationFor(redraw, null), redraw)
})
