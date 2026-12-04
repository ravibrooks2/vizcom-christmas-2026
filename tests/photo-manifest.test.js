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
  assert.equal(Object.hasOwn(manifest, 'fallback'), false)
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

test('empty collections retain illustration paths without creating a winner photo fallback', () => {
  const manifest = buildPhotoManifest([])

  assert.deepEqual(manifest.placeholders, summerIllustrations.map((path) => `photos/${path}`))
  assert.equal(Object.hasOwn(manifest, 'fallback'), false)
  assert.deepEqual(manifest.warnings, [])
})

test('real photos preserve deterministic contestant matching and duplicate warnings', () => {
  const manifest = buildPhotoManifest([
    '25-Z.png', '25-A.jpg', '66 Out of range.png', '01 Person.png',
    ...originals, ...summerIllustrations,
  ])

  assert.deepEqual(manifest.winners, { '01': 'photos/01%20Person.png', '25': 'photos/25-A.jpg' })
  assert.equal(Object.hasOwn(manifest, 'fallback'), false)
  assert.deepEqual(manifest.warnings, [
    'Skipping duplicate photo for contestant 25: 25-Z.png. Using photos/25-A.jpg.',
  ])
})

test('staff images replace legacy photos while preserving illustrations and exact filename case', () => {
  const manifest = buildPhotoManifest([
    ...originals, ...summerIllustrations, '25 Old portrait.png', 'Old slideshow.png',
  ], {
    staffImages: ['Sam Philp.png', '13.PNG', '25.png', '01.png', 'John Philp.png'],
  })

  assert.deepEqual(manifest.placeholders, summerIllustrations.map((path) => `photos/${path}`))
  assert.deepEqual(manifest.photos, [
    'ai-staff-members/01.png',
    'ai-staff-members/13.PNG',
    'ai-staff-members/25.png',
    'ai-staff-members/John%20Philp.png',
    'ai-staff-members/Sam%20Philp.png',
  ])
  assert.deepEqual(manifest.winners, {
    '13': 'ai-staff-members/13.PNG',
    '25': 'ai-staff-members/25.png',
    '01': 'ai-staff-members/01.png',
  })
})

test('staff portraits require a whole numeric filename and never fall back to a named person', () => {
  const manifest = buildPhotoManifest([], {
    staffImages: [
      '1.png', '00.png', '66.png', '100.png', '25 Brendon.png',
      'John Philp.png', 'Guest Photos/65.png', 'Guests/40 David.png',
    ],
  })

  assert.deepEqual(manifest.winners, {
    '65': 'ai-staff-members/Guest%20Photos/65.png',
    '01': 'ai-staff-members/1.png',
  })
  assert.equal(manifest.photos.length, 8)

  const namedOnly = buildPhotoManifest(['25 Old portrait.png'], { staffImages: ['Brad Ennis.png'] })
  assert.deepEqual(namedOnly.winners, {})
  assert.deepEqual(namedOnly.photos, ['ai-staff-members/Brad%20Ennis.png'])
  assert.equal(Object.hasOwn(namedOnly, 'fallback'), false)
})

test('empty staff collections preserve legacy matching and configured directories encode each path segment', () => {
  const legacyImages = ['25 Brendon.png', ...summerIllustrations]
  assert.deepEqual(
    buildPhotoManifest(legacyImages, { staffImages: [] }),
    buildPhotoManifest(legacyImages),
  )

  const manifest = buildPhotoManifest(['25 Brendon.png', 'placeholder-cove.png'], {
    directory: 'Event Photos',
    staffDirectory: 'Staff Pictures/2026',
    staffImages: ['Rehearsal/25.PNG', 'Guests/Résumé & Co.png'],
  })
  assert.deepEqual(manifest.placeholders, ['Event%20Photos/placeholder-cove.png'])
  assert.deepEqual(manifest.winners, { '25': 'Staff%20Pictures/2026/Rehearsal/25.PNG' })
  assert.deepEqual(manifest.photos, [
    'Staff%20Pictures/2026/Guests/R%C3%A9sum%C3%A9%20%26%20Co.png',
    'Staff%20Pictures/2026/Rehearsal/25.PNG',
  ])
})
