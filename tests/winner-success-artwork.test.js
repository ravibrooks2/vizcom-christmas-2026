import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { winnerSuccessArtworkFor, winnerSuccessArtworks, grandWinnerSuccessArtwork } from '../src/features/draw/model/winnerSuccessArtwork.js'
import { validateWinner } from '../src/features/draw/model/drawState.js'
import { prizes, grandPrize } from '../src/data/prizes.js'
import { pendingRoundCases } from './helpers/flowFixtures.js'

const ordinary = { slide: prizes[0], value: '42', validation: { ok: true }, previewedValue: '42' }

test('reactions wait for the current preview and never cover validation failures', () => {
  assert.equal(winnerSuccessArtworkFor({ ...ordinary, previewedValue: null }), null)
  assert.equal(winnerSuccessArtworkFor({ ...ordinary, value: '43' }), null)
  assert.equal(winnerSuccessArtworkFor({ ...ordinary, validation: { ok: false, message: 'Already won' } }), null)
  for (const value of ['', '00', '0', '66', '100', 'abc', '-1']) {
    assert.equal(winnerSuccessArtworkFor({ ...ordinary, value, previewedValue: value }), null)
  }
})

test('ordinary selections use all eight stable hairstyles and padded numbers agree', () => {
  const variants = new Set()
  for (let number = 1; number <= 65; number++) {
    const value = String(number)
    const art = winnerSuccessArtworkFor({ ...ordinary, value, previewedValue: value })
    variants.add(art)
    assert.equal(winnerSuccessArtworkFor({ ...ordinary, value, previewedValue: value }), art)
    const padded = value.padStart(2, '0')
    assert.equal(winnerSuccessArtworkFor({ ...ordinary, value: padded, previewedValue: padded }), art)
  }
  assert.equal(variants.size, 8)
  assert.deepEqual(variants, new Set(winnerSuccessArtworks))
})

test('confirmation can bypass the numeric preview while retaining validation guards', () => {
  assert.ok(winnerSuccessArtworkFor({ ...ordinary, settling: true, previewedValue: null }))
  assert.equal(winnerSuccessArtworkFor({ ...ordinary, settling: true, validation: { ok: false } }), null)
  assert.equal(winnerSuccessArtworkFor({ ...ordinary, slide: grandPrize, settling: true }), grandWinnerSuccessArtwork)
})

test('real original, redraw and locked Grand Prize eligibility controls the reaction', () => {
  for (const { state, id, number } of pendingRoundCases()) {
    const slide = id === 'finale-grand' ? grandPrize : id.startsWith('redraw-') ? { ...prizes[0], id, redrawOf: 'amazon' } : prizes[0]
    const accepted = validateWinner(slide, number, state)
    assert.equal(accepted.ok, true)
    const art = winnerSuccessArtworkFor({ slide, value: number, validation: accepted, previewedValue: number })
    assert.equal(art === grandWinnerSuccessArtwork, Boolean(slide.isGrand))
    assert.ok(art)
    const invalid = id === 'finale-grand' ? '65' : '66'
    assert.equal(winnerSuccessArtworkFor({ slide, value: invalid, validation: validateWinner(slide, invalid, state), previewedValue: invalid }), null)
  }
})

test('every reaction points to its delivered transparent PNG', () => {
  for (const art of [...winnerSuccessArtworks, grandWinnerSuccessArtwork]) {
    assert.ok(existsSync(new URL(`../public/${art.src}`, import.meta.url)), art.src)
    assert.equal(art.width / art.height, 1.5)
    assert.ok(art.message)
  }
})
