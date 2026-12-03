import test from 'node:test'
import assert from 'node:assert/strict'
import { isTestModeShortcut } from '../src/features/test-mode/model/shortcut.js'

const keyboardEvent = (overrides = {}) => ({
  key: 'T',
  shiftKey: true,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  isComposing: false,
  ...overrides,
})

test('Shift+T is recognized independently of letter case', () => {
  assert.equal(isTestModeShortcut(keyboardEvent()), true)
  assert.equal(isTestModeShortcut(keyboardEvent({ key: 't' })), true)
})

test('plain T remains available for holding-screen text controls', () => {
  assert.equal(isTestModeShortcut(keyboardEvent({ key: 't', shiftKey: false })), false)
  assert.equal(isTestModeShortcut(keyboardEvent({ key: 'T', shiftKey: false })), false)
  assert.equal(isTestModeShortcut(keyboardEvent({ key: 'h' })), false)
})

test('browser modifier shortcuts and text composition do not toggle test mode', () => {
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'isComposing']) {
    assert.equal(isTestModeShortcut(keyboardEvent({ [modifier]: true })), false, modifier)
  }
})
