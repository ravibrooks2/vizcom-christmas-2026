import test from 'node:test'
import assert from 'node:assert/strict'
import { fixedPresentLayout } from '../src/features/draw/model/cornerLayout.js'

test('each corner keeps five fixed gifts and all ten PNGs are distinct', () => {
  assert.deepEqual(Object.keys(fixedPresentLayout), ['left', 'right'])
  for (const gifts of Object.values(fixedPresentLayout)) {
    assert.deepEqual(gifts.map(({ slot }) => slot), [0, 1, 2, 3, 4])
  }
  assert.deepEqual(fixedPresentLayout.left.map(({ palette }) => palette),
    ['plum', 'gold', 'midnight', 'evergreen', 'lavender'])
  assert.deepEqual(fixedPresentLayout.right.map(({ palette }) => palette),
    ['berry', 'gold', 'evergreen', 'midnight', 'teal'])

  const assets = Object.values(fixedPresentLayout).flat().map(({ asset }) => asset)
  assert.equal(new Set(assets).size, 10)
  for (const asset of assets) assert.match(asset, /^[a-z-]+\.png$/)
})

test('consumers cannot change the shared gift arrangement or its colours', () => {
  for (const gifts of Object.values(fixedPresentLayout)) {
    assert.throws(() => gifts.pop(), TypeError)
    assert.throws(() => { gifts[0].palette = 'gold' }, TypeError)
    assert.throws(() => { gifts[0].slot = 2 }, TypeError)
    assert.throws(() => { gifts[0].asset = 'replacement.png' }, TypeError)
  }
  assert.throws(() => { fixedPresentLayout.left = [] }, TypeError)
})
