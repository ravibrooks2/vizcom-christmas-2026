import test from 'node:test'
import assert from 'node:assert/strict'
import { getPrizeSpotlightPose, getPrizeSpotlightRect } from '../src/features/draw/model/prizeSpotlight.js'

function geometry({
  scale = 0.5, width = 1920, height = 1080, cardWidth = 876, cardHeight = 493,
  headingBottom = 220, shortlistTop = null, contentLeft = 100, contentTop = 70,
  cardLeft = 80, cardTop = 300,
} = {}) {
  const bounds = { left: 37, top: 23, width, height, bottom: 23 + height }
  const contentBounds = { left: contentLeft, top: contentTop, width: 1800 * scale }
  const headingBounds = headingBottom === null ? null : { bottom: headingBottom }
  const shortlistBounds = shortlistTop === null ? null : { top: shortlistTop }
  const slide = { getBoundingClientRect: () => bounds }
  const content = {
    offsetWidth: 1800,
    getBoundingClientRect: () => contentBounds,
    querySelector: (selector) => {
      const rect = selector === '.slide-heading' ? headingBounds
        : selector === '.finale-shortlist.in' ? shortlistBounds : null
      return rect ? { getBoundingClientRect: () => rect } : null
    },
  }
  const card = { offsetLeft: cardLeft, offsetTop: cardTop, offsetWidth: cardWidth, offsetHeight: cardHeight }
  return { slide, content, card, bounds, contentBounds, headingBounds, shortlistBounds, scale }
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${message}: ${actual} versus ${expected}`)
}

test('spotlight rectangles stay centered and fit the heading and viewport at different canvas scales', () => {
  for (const options of [
    {},
    { scale: 0.72, width: 3840, height: 2160, cardWidth: 1752, cardHeight: 986 },
    { scale: 0.41, width: 3440, height: 1440, cardWidth: 1752, cardHeight: 986 },
    { scale: 1, width: 390, height: 844, cardWidth: 340, cardHeight: 191, headingBottom: 210 },
    { scale: 1, cardWidth: 3000, cardHeight: 500 },
    { scale: 0.8, cardWidth: 1000, cardHeight: 1600, headingBottom: 280 },
  ]) {
    const { slide, content, card, bounds, headingBounds, scale } = geometry(options)
    const pose = getPrizeSpotlightPose(card, content, slide)
    const rect = getPrizeSpotlightRect(card, content, slide)
    assert.ok(pose && rect)
    near(rect.left + rect.width / 2, bounds.left + bounds.width / 2, 'Horizontal center')
    const top = Math.max(bounds.top + 32 * scale, headingBounds.bottom + 32 * scale)
    const bottom = bounds.bottom - 32 * scale
    near(rect.top + rect.height / 2, (top + bottom) / 2, 'Vertical center below heading')
    assert.ok(pose.scale <= 1.5 && pose.scale > 0)
    assert.ok(rect.width <= bounds.width * 0.92 + 1e-7)
    assert.ok(rect.top >= top - 1e-7)
    assert.ok(rect.bottom <= bottom + 1e-7)
    near(rect.width / rect.height, card.offsetWidth / card.offsetHeight, 'Artwork aspect ratio')
    near(rect.right - rect.left, rect.width, 'Rectangle width')
    near(rect.bottom - rect.top, rect.height, 'Rectangle height')
  }
})

test('roomy spotlight layouts retain the existing maximum 1.5 enlargement', () => {
  const { slide, content, card } = geometry()
  const pose = getPrizeSpotlightPose(card, content, slide)
  const rect = getPrizeSpotlightRect(card, content, slide)
  assert.equal(pose.scale, 1.5)
  assert.equal(rect.width, card.offsetWidth * 0.5 * 1.5)
  assert.equal(rect.height, card.offsetHeight * 0.5 * 1.5)
})

test('reference and actual layouts produce the same screen rectangle despite different local origins', () => {
  const original = geometry()
  const reference = geometry({ contentLeft: -350, contentTop: 420, cardLeft: 630, cardTop: 17 })
  const expected = getPrizeSpotlightRect(original.card, original.content, original.slide)
  const actual = getPrizeSpotlightRect(reference.card, reference.content, reference.slide)
  for (const key of Object.keys(expected)) near(actual[key], expected[key], key)

  const pose = getPrizeSpotlightPose(reference.card, reference.content, reference.slide)
  near(actual.left, reference.contentBounds.left +
    (reference.card.offsetLeft + reference.card.offsetWidth / 2 + pose.x) * reference.scale - actual.width / 2,
  'Center-origin transform conversion')
})

test('scaling the complete presentation scales every spotlight rectangle coordinate equally', () => {
  const original = geometry({ shortlistTop: 950 })
  const enlarged = geometry({ scale: 1, width: 3840, height: 2160, headingBottom: 440, shortlistTop: 1900,
    contentLeft: 200, contentTop: 140 })
  enlarged.bounds.left = original.bounds.left * 2
  enlarged.bounds.top = original.bounds.top * 2
  enlarged.bounds.bottom = original.bounds.bottom * 2
  const expected = getPrizeSpotlightRect(original.card, original.content, original.slide)
  const actual = getPrizeSpotlightRect(enlarged.card, enlarged.content, enlarged.slide)
  for (const key of Object.keys(expected)) near(actual[key], expected[key] * 2, key)
})

test('grand-prize shortlist space is reserved without changing horizontal alignment', () => {
  const { slide, content, card, bounds, scale, shortlistBounds } = geometry({ shortlistTop: 620, cardHeight: 1600 })
  const rect = getPrizeSpotlightRect(card, content, slide)
  assert.ok(rect.bottom <= shortlistBounds.top - 32 * scale + 1e-7)
  near(rect.left + rect.width / 2, bounds.left + bounds.width / 2, 'Shortlist round horizontal center')

  const noHeading = geometry({ headingBottom: null })
  const bareRect = getPrizeSpotlightRect(noHeading.card, noHeading.content, noHeading.slide)
  near(bareRect.top + bareRect.height / 2, noHeading.bounds.top + noHeading.bounds.height / 2,
    'A layout without a heading centers in the slide')
})

test('unmeasurable cards and collapsed content have no spotlight pose or rectangle', () => {
  for (const missing of ['width', 'height', 'content']) {
    const { slide, content, card, contentBounds } = geometry()
    if (missing === 'width') card.offsetWidth = 0
    if (missing === 'height') card.offsetHeight = 0
    if (missing === 'content') contentBounds.width = 0
    assert.equal(getPrizeSpotlightPose(card, content, slide), null)
    assert.equal(getPrizeSpotlightRect(card, content, slide), null)
  }
})
