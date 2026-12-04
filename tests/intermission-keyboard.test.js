import test from 'node:test'
import assert from 'node:assert/strict'
import { slides } from '../src/data/slides.js'
import { presentationNavigationAction } from '../src/features/draw/hooks/usePresentationKeyboard.js'
import { createDrawState, drawReducer } from '../src/features/draw/model/drawState.js'

test('each standard forward key advances directly from an early or completed held break', () => {
  for (const beat of [0, 2]) {
    const state = { ...createDrawState(), slideIndex: slides.findIndex(({ id }) => id === 'intermission'),
      beat, holdingMode: 'placeholders', intermissionEndsAt: 1201000 }
    for (const key of [' ', 'ArrowRight', 'PageDown']) {
      const type = presentationNavigationAction(key, { slideId: 'intermission', holdingMode: state.holdingMode })
      assert.equal(type, 'NEXT')
      const next = drawReducer(state, { type })
      assert.equal(slides[next.slideIndex].id, 'special-thanks')
      assert.equal(next.holdingMode, null)
      assert.equal(next.intermissionEndsAt, state.intermissionEndsAt)
    }
  }
})

test('held breaks permit only forward navigation and other held screens keep all slide navigation blocked', () => {
  const navigationKeys = [' ', 'ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp', 'Home', 'End', 'w']
  for (const key of ['ArrowLeft', 'PageUp', 'Home', 'End', 'w']) {
    assert.equal(presentationNavigationAction(key, { slideId: 'intermission', holdingMode: 'placeholders' }), null)
  }
  for (const context of [
    { slideId: 'title', holdingMode: 'placeholders' },
    { slideId: 'special-thanks', holdingMode: 'placeholders' },
    { slideId: 'intermission', holdingMode: 'photos' },
    { slideId: 'finale-results', holdingMode: 'photos' },
    { slideId: 'intermission', holdingMode: 'other' },
  ]) {
    for (const key of navigationKeys) assert.equal(presentationNavigationAction(key, context), null)
  }
})

test('ordinary slide navigation retains its existing key map after holding ends', () => {
  for (const [key, expected] of [[' ', 'NEXT'], ['ArrowRight', 'NEXT'], ['PageDown', 'NEXT'],
    ['ArrowLeft', 'BACK'], ['PageUp', 'BACK'], ['Home', 'HOME'], ['End', 'END'], ['W', 'OPEN_WINNER']]) {
    assert.equal(presentationNavigationAction(key, { slideId: 'intermission', holdingMode: null }), expected)
  }
  for (const key of ['Enter', 'h', 'Escape', 't']) assert.equal(presentationNavigationAction(key), null)
})
