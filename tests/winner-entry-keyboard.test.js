import test from 'node:test'
import assert from 'node:assert/strict'
import { winnerEntryKeyAction } from '../src/features/draw/model/winnerEntryKeyAction.js'

test('winner entry permits Back and cancel without treating number-entry keys as slide navigation', () => {
  assert.equal(winnerEntryKeyAction({ key: 'ArrowLeft' }), 'BACK')
  assert.equal(winnerEntryKeyAction({ key: 'PageUp' }), 'BACK')
  assert.equal(winnerEntryKeyAction({ key: 'Escape' }), 'CLOSE_WINNER')
  for (const key of ['ArrowRight', 'Enter', 'Backspace', 'Delete', 'Home', 'End', '1', ' ']) {
    assert.equal(winnerEntryKeyAction({ key }), null)
  }
})

test('entry navigation leaves browser shortcuts, composition, and already-handled events alone', () => {
  for (const key of ['ArrowLeft', 'PageUp', 'Escape']) {
    assert.equal(winnerEntryKeyAction({ key, nativeEvent: { isComposing: true } }), null)
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'isComposing', 'repeat', 'defaultPrevented']) {
      assert.equal(winnerEntryKeyAction({ key, [modifier]: true }), null, `${key} with ${modifier}`)
    }
  }
})
