import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { getPrizeGalleryRevealOrder } from '../src/features/finale/model/prizeGalleryReveal.js'

test('gallery starts at the top, travels clockwise and finishes in the centre without reordering the draw', () => {
  const drawOrder = prizes.map(({ id }) => id)
  const revealOrder = getPrizeGalleryRevealOrder(prizes)
  assert.deepEqual(revealOrder, [
    'rm-williams', 'mandoon-estate', 'barbaro-butchers', 'the-iconic',
    'coles-myer', 'amazon', 'delonghi-coffee',
  ])
  assert.equal(new Set(revealOrder).size, prizes.length)
  assert.deepEqual(revealOrder.map((id) => drawOrder.indexOf(id)), [1, 2, 5, 4, 3, 0, 6],
    'Reveal ranks follow the existing top, right, bottom, left and centre slots')
  assert.deepEqual(prizes.map(({ id }) => id), drawOrder, 'Actual draw order and grid placement stay intact')
})

test('gallery reveal ranks stay consecutive when a subset of prizes is used', () => {
  const subset = prizes.filter(({ id }) => ['amazon', 'rm-williams', 'delonghi-coffee'].includes(id))
  assert.deepEqual(getPrizeGalleryRevealOrder(subset), ['rm-williams', 'amazon', 'delonghi-coffee'])
  assert.deepEqual(getPrizeGalleryRevealOrder([]), [])
})
