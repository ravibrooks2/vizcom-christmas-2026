import test from 'node:test'
import assert from 'node:assert/strict'
import { measureSlideContent } from '../src/features/draw/hooks/useSlideLayout.js'

function layout(t, { bodyHeight = 1000, headerHeight = 380, fixedHeader = true } = {}) {
  const properties = new Map()
  const header = { offsetHeight: headerHeight }
  const body = { offsetHeight: bodyHeight }
  const slide = {
    clientHeight: 2160,
    scrollTop: 25,
    style: { setProperty: (name, value) => properties.set(name, String(value)) },
    querySelector: () => null,
  }
  const content = {
    offsetHeight: headerHeight + 32 + bodyHeight,
    querySelector: (selector) => !fixedHeader ? null
      : selector === '[data-slide-fixed-header]' ? header
        : selector === '[data-slide-body]' ? body : null,
  }
  t.mock.method(globalThis, 'getComputedStyle', (element) => element === slide
    ? { paddingTop: '72px', paddingBottom: '76px' }
    : { rowGap: '32px' })
  return { slide, content, properties }
}

// Node does not provide the browser's style reader; each fixture replaces it.
if (!globalThis.getComputedStyle) globalThis.getComputedStyle = () => ({})

test('opening headers stay unscaled and at the top for short and tall bodies', (t) => {
  for (const bodyHeight of [800, 1500, 2200]) {
    const { slide, content, properties } = layout(t, { bodyHeight })
    assert.deepEqual(measureSlideContent(slide, content, true), { scale: 1, offset: 0 })
    assert.equal(properties.get('--slide-fit-scale'), '1')
    assert.equal(properties.get('--slide-fit-offset'), '0px')
    const scale = Number(properties.get('--slide-body-fit-scale'))
    const offset = parseFloat(properties.get('--slide-body-fit-offset'))
    const available = 2160 - 72 - 76 - 380 - 32
    assert.ok(offset >= 0)
    assert.ok(offset + bodyHeight * scale <= available + 1e-7)
    assert.ok(Math.abs(offset + bodyHeight * scale / 2 - available / 2) < 1e-7)
    assert.equal(slide.scrollTop, 0)
  }
})

test('a wrapped header reserves its full height before the body fits', (t) => {
  const { slide, content, properties } = layout(t, { headerHeight: 500, bodyHeight: 2200 })
  measureSlideContent(slide, content, true)
  assert.equal(Number(properties.get('--slide-body-fit-scale')), (2012 - 500 - 32) / 2200)
  assert.equal(properties.get('--slide-fit-scale'), '1')
})

test('mobile layouts reset body fitting and retain normal scrolling', (t) => {
  const { slide, content, properties } = layout(t, { bodyHeight: 2200 })
  measureSlideContent(slide, content, true)
  slide.scrollTop = 100
  measureSlideContent(slide, content, false)
  assert.equal(properties.get('--slide-body-fit-scale'), '1')
  assert.equal(properties.get('--slide-body-fit-offset'), '0px')
  assert.equal(slide.scrollTop, 100)
})

test('other slides keep their existing whole-content fitting', (t) => {
  const { slide, content } = layout(t, { bodyHeight: 2200, fixedHeader: false })
  const result = measureSlideContent(slide, content, true)
  assert.equal(result.scale, 2012 / content.offsetHeight)
  assert.equal(result.offset, 0)
})
