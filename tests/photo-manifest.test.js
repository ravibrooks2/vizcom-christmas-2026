import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPhotoManifest } from '../scripts/refresh-photos.mjs'

const originals = Array.from({ length: 12 }, (_, index) =>
  `placeholder-${String(index + 1).padStart(2, '0')}.svg`,
)
const summerIllustrations = Array.from({ length: 10 }, (_, index) =>
  `placeholder-${String(index + 3).padStart(2, '0')}.png`,
)

test('holding illustrations use the ten new PNGs without old SVGs or winter scenes', () => {
  const manifest = buildPhotoManifest([
    ...originals, ...summerIllustrations, 'Brad Ennis.png', '25 Brendon.png',
  ])

  assert.deepEqual(manifest.placeholders, summerIllustrations.map((path) => `photos/${path}`))
  assert.deepEqual(manifest.photos, ['photos/25%20Brendon.png', 'photos/Brad%20Ennis.png'])
  assert.deepEqual(manifest.winners, { '25': 'photos/25%20Brendon.png' })
})

test('retained source SVGs cannot reintroduce the original slideshow during refresh', () => {
  const manifest = buildPhotoManifest(originals)

  assert.deepEqual(manifest.placeholders, summerIllustrations.map((path) => `photos/${path}`))
  assert.deepEqual(manifest.photos, [])
  assert.equal(manifest.fallback, 'photos/placeholder-03.png')
})

test('custom nested illustrations remain separate from photos and prefer PNG to duplicate formats', () => {
  const manifest = buildPhotoManifest([
    'Summer Scenes/Placeholder-Cove.svg',
    'Summer Scenes/Placeholder-Cove.webp',
    'Summer Scenes/Placeholder-Cove.png',
    'Summer Scenes/placeholder-picnic.svg',
    'Summer Scenes/25 Brendon.png',
    'Résumé & Co.png',
  ])

  assert.deepEqual(manifest.placeholders, [
    'photos/Summer%20Scenes/Placeholder-Cove.png',
    'photos/Summer%20Scenes/placeholder-picnic.svg',
  ])
  assert.deepEqual(manifest.photos, [
    'photos/R%C3%A9sum%C3%A9%20%26%20Co.png',
    'photos/Summer%20Scenes/25%20Brendon.png',
  ])
  assert.deepEqual(manifest.winners, { '25': 'photos/Summer%20Scenes/25%20Brendon.png' })
})

test('empty collections retain the summer PNG fallback paths', () => {
  const manifest = buildPhotoManifest([])

  assert.deepEqual(manifest.placeholders, summerIllustrations.map((path) => `photos/${path}`))
  assert.equal(manifest.fallback, 'photos/placeholder-03.png')
  assert.deepEqual(manifest.warnings, [])
})

test('real photos preserve deterministic contestant matching and duplicate warnings', () => {
  const manifest = buildPhotoManifest([
    '25-Z.png', '25-A.jpg', '66 Out of range.png', '01 Person.png',
    ...originals, ...summerIllustrations,
  ])

  assert.deepEqual(manifest.winners, { '01': 'photos/01%20Person.png', '25': 'photos/25-A.jpg' })
  assert.equal(manifest.fallback, 'photos/01%20Person.png')
  assert.deepEqual(manifest.warnings, [
    'Skipping duplicate photo for contestant 25: 25-Z.png. Using photos/25-A.jpg.',
  ])
})
