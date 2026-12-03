import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { slides } from '../src/data/slides.js'
import { createDrawState, validateWinner } from '../src/features/draw/model/drawState.js'
import { winnerErrorArtworkFor } from '../src/features/draw/model/winnerErrorArtwork.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'
import { immediateRedraw, lockedDraw, originals } from './helpers/flowFixtures.js'

const slideById = (id) => slides.find((slide) => slide.id === id)
const errorFor = (id, value, state) => {
  const result = validateWinner(slideById(id), value, state)
  assert.equal(result.ok, false, `Expected ${value} to be rejected on ${id}`)
  return result.message
}

test('the six actual winner validation cases select the corresponding generated error artwork', () => {
  const replacementAwarded = createDrawState(confirmedSavedDraw(
    { amazon: '01' }, { amazon: '01' }, { replacements: { amazon: '11' } },
  ))
  const secondRedraw = createDrawState(confirmedSavedDraw(
    originals, { amazon: '01', 'rm-williams': '02' }, { replacements: { amazon: '11' } },
  ))
  const cases = [
    [errorFor('amazon', '66', createDrawState()), 'number-out-of-range'],
    [errorFor('rm-williams', '04', createDrawState({ winners: { 'coles-myer': '04' } })), 'already-won-original'],
    [errorFor('rm-williams', '11', replacementAwarded), 'already-won-redrawn'],
    [errorFor('redraw-amazon', '01', immediateRedraw()), 'redraw-original-winner'],
    [errorFor('redraw-rm-williams', '11', secondRedraw), 'redraw-returned-winner'],
    [errorFor('finale-grand', '11', lockedDraw()), 'ineligible-grand-prize-entrant'],
  ]
  const manifest = JSON.parse(readFileSync(new URL('../public/illustrations/winner-errors/manifest.json', import.meta.url), 'utf8'))

  for (const [message, kind] of cases) {
    const selected = winnerErrorArtworkFor(message)
    const variant = manifest.variants.find((entry) => entry.errorType === kind)
    assert.ok(variant, `Expected a generated asset for ${kind}`)
    assert.equal(selected.kind, kind, message)
    assert.equal(selected.src, `illustrations/winner-errors/${variant.file}`)
    assert.equal(selected.width, 1536)
    assert.equal(selected.height, 1024)
    assert.equal(selected.fallback, false)
  }
})

test('all approved fixed bubble copies map to their own variant, including generic named-winner copy', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/illustrations/winner-errors/manifest.json', import.meta.url), 'utf8'))
  for (const variant of manifest.variants) {
    assert.equal(winnerErrorArtworkFor(variant.message).kind, variant.errorType, variant.message)
  }
})

test('locked or out-of-order draw guards select the blank fallback instead of incorrect fixed copy', () => {
  const messages = [
    errorFor('amazon', '01', lockedDraw()),
    errorFor('finale-grand', '11', immediateRedraw()),
    errorFor('redraw-amazon', '11', createDrawState()),
    'The original winners changed after choices were locked. Restore the recorded winners or reset the draw.',
    'This replacement winner keeps the prize. The award is final.',
    'Clear the grand-prize winner before changing a returned-prize winner.',
    'Nobody surrendered a prize, so there is no grand-prize draw.',
    'Announce a winner for every returned prize before the grand-prize draw.',
    'Enter a valid winning number.',
    'An unexpected validation message that must keep its own text.',
  ]
  for (const message of messages) {
    const selected = winnerErrorArtworkFor(message)
    assert.equal(selected.fallback, true, message)
    assert.equal(selected.kind, 'fallback')
    assert.equal(selected.src, 'illustrations/winner-errors/greg-error-fallback-brunette-waves.png')
  }
})

test('successful validation and missing messages do not request error artwork', () => {
  const valid = validateWinner(slideById('amazon'), '42', createDrawState())
  assert.equal(valid.ok, true)
  for (const message of [valid.message, '', '  ', undefined, null]) {
    assert.equal(winnerErrorArtworkFor(message), null)
  }
})
