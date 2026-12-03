import test from 'node:test'
import assert from 'node:assert/strict'
import { getRibbonIntroPose } from '../src/features/finale/model/ribbonEntrance.js'

function geometry({ canvasScale = 0.5, width = 1600, height = 300,
  left = 100, top = 20, headerLeft = 70, headerTop = 80,
  viewport = { width: 1920, height: 1080 } } = {}) {
  const headerBounds = { left: headerLeft, top: headerTop, width: 2000 * canvasScale }
  const header = { offsetWidth: 2000, clientLeft: 0, clientTop: 0,
    getBoundingClientRect: () => headerBounds }
  const ribbon = { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height,
    offsetParent: header,
    getBoundingClientRect: () => { throw new Error('The animated ribbon bounds must not be read') } }
  return { ribbon, header, headerBounds, canvasScale, viewport, left, top }
}

function near(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${label}: ${actual} versus ${expected}`)
}

test('ribbon intro centres on the viewport across canvas scales and aspect ratios', () => {
  for (const options of [
    {},
    { canvasScale: 0.33, viewport: { width: 1280, height: 720 } },
    { canvasScale: 0.6, viewport: { width: 3440, height: 1440 } },
    { canvasScale: 1, width: 350, height: 90, viewport: { width: 390, height: 844 } },
    { canvasScale: 1, width: 1400, height: 240, viewport: { width: 390, height: 844 } },
    { canvasScale: 0.8, width: 500, height: 900, viewport: { width: 1280, height: 720 } },
  ]) {
    const scene = geometry(options)
    const { ribbon, header, headerBounds, canvasScale, viewport, left, top } = scene
    const pose = getRibbonIntroPose(ribbon, header, viewport)
    assert.ok(pose && pose.scale > 0 && pose.scale <= 1.2)
    const centerX = headerBounds.left + (left + ribbon.offsetWidth / 2 + pose.x) * canvasScale
    const centerY = headerBounds.top + (top + ribbon.offsetHeight / 2 + pose.y) * canvasScale
    near(centerX, viewport.width / 2, 'Horizontal centre')
    near(centerY, viewport.height / 2, 'Vertical centre')
    const displayedWidth = ribbon.offsetWidth * canvasScale * pose.scale
    const displayedHeight = ribbon.offsetHeight * canvasScale * pose.scale
    assert.ok(displayedWidth <= viewport.width * 0.9 + 1e-7)
    assert.ok(displayedHeight <= viewport.height * 0.45 + 1e-7)
    near(displayedWidth / displayedHeight, ribbon.offsetWidth / ribbon.offsetHeight, 'Ribbon proportions')
  }
})

test('nested positioned ancestors and header borders contribute to the natural ribbon origin', () => {
  const scene = geometry({ width: 1200, height: 200, headerLeft: 31, headerTop: 47,
    viewport: { width: 1280, height: 720 } })
  scene.header.clientLeft = 6
  scene.header.clientTop = 8
  const nested = { offsetLeft: 120, offsetTop: 70, clientLeft: 3, clientTop: 5, offsetParent: scene.header }
  Object.assign(scene.ribbon, { offsetLeft: 60, offsetTop: 30, offsetParent: nested })
  const pose = getRibbonIntroPose(scene.ribbon, scene.header, scene.viewport)
  assert.equal(pose.x, 429)
  assert.equal(pose.y, 413)
})

test('repeated measurement ignores a previously transformed ribbon', () => {
  const { ribbon, header, viewport } = geometry()
  const initial = getRibbonIntroPose(ribbon, header, viewport)
  ribbon.style = { transform: 'translate(800px, 500px) scale(1.2)' }
  assert.deepEqual(getRibbonIntroPose(ribbon, header, viewport), initial)
})

test('unavailable or invalid geometry produces no pose', () => {
  for (const mutate of [
    (scene) => { scene.ribbon = null },
    (scene) => { scene.header = null },
    (scene) => { scene.ribbon.offsetWidth = 0 },
    (scene) => { scene.ribbon.offsetHeight = NaN },
    (scene) => { scene.ribbon.offsetLeft = Infinity },
    (scene) => { scene.ribbon.offsetParent = null },
    (scene) => { scene.ribbon.offsetParent = scene.ribbon },
    (scene) => { scene.header.offsetWidth = 0 },
    (scene) => { scene.headerBounds.width = 0 },
    (scene) => { scene.headerBounds.left = NaN },
    (scene) => { scene.header.getBoundingClientRect = null },
    (scene) => { scene.viewport.width = 0 },
    (scene) => { scene.viewport.height = Infinity },
  ]) {
    const scene = geometry()
    mutate(scene)
    assert.equal(getRibbonIntroPose(scene.ribbon, scene.header, scene.viewport), null)
  }
})
