import test from 'node:test'
import assert from 'node:assert/strict'
import { createFinaleState as create } from '../src/features/finale/model/finaleState.js'
import { prizes } from '../src/data/prizes.js'

const contestantNumbers = Array.from({ length: 65 }, (_, index) => String(index + 1).padStart(2, '0'))
const winners = Object.fromEntries(prizes.map((prize, index) => [prize.id, contestantNumbers[index]]))
const make = (saved) => create({ prizes, contestantNumbers, saved })
function reviewed(choices = {}) {
  const state = make()
  prizes.forEach(({ id }) => assert.equal(state.confirmDecision(id, choices[id] ?? 'keep', winners).ok, true))
  return state
}
function completed() {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  state.setReplacement('amazon', '11', winners)
  state.setReplacement('delonghi-coffee', '12', winners)
  assert.equal(state.lock(winners).ok, true)
  assert.equal(state.setGrand('01', winners).ok, true)
  return state
}

test('KEEP awards the original prize, RISK enters the Grand Prize, and FORFEIT enters neither', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  assert.deepEqual(state.getEntries(winners), [{ prizeId: 'amazon', number: '01' }])
  assert.deepEqual(state.returnedPrizes(winners).map(({ id }) => id), ['amazon', 'delonghi-coffee'])
  assert.deepEqual(state.getSnapshot().decisions['rm-williams'], { number: '02', choice: 'keep' })
})

test('a decision is final before summary locking and old toggle and unlock APIs cannot undo it', () => {
  const state = make()
  assert.equal(state.confirmDecision('amazon', 'enter', winners).ok, true)
  const before = state.getSnapshot()
  for (const choice of ['keep', 'enter', 'forfeit']) assert.equal(state.confirmDecision('amazon', choice, winners).ok, false)
  assert.equal(state.toggle('amazon', winners).ok, false)
  assert.equal(state.unlock().ok, false)
  assert.deepEqual(state.getSnapshot(), before)
})

test('decisions require a valid original winner and supported choice', () => {
  const state = make()
  assert.equal(state.confirmDecision('amazon', 'enter', {}).ok, false)
  assert.equal(state.confirmDecision('john-philp-1', 'enter', { 'john-philp-1': '08' }).ok, false)
  assert.equal(state.confirmDecision('amazon', 'invented', winners).ok, false)
  assert.deepEqual(state.getEntries(winners), [])
})

test('RISK and FORFEIT enable immediate redraws before the other originals or summary lock', () => {
  const state = make()
  const partial = { amazon: '01', 'rm-williams': '02' }
  state.confirmDecision('amazon', 'enter', partial)
  state.confirmDecision('rm-williams', 'forfeit', partial)
  assert.equal(state.isLocked(), false)
  assert.equal(state.setReplacement('amazon', '11', partial).ok, true)
  assert.equal(state.setReplacement('rm-williams', '12', partial).ok, true)
  assert.deepEqual(state.getSnapshot().replacements, { amazon: '11', 'rm-williams': '12' })
  assert.deepEqual(state.getEntries(partial), [{ prizeId: 'amazon', number: '01' }])
})

test('redraw recipients exclude every selected original and previous replacement', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  for (const value of Object.values(winners)) assert.equal(state.validateReplacement('amazon', value, winners).ok, false)
  assert.equal(state.setReplacement('amazon', '11', winners).ok, true)
  assert.equal(state.setReplacement('delonghi-coffee', '11', winners).ok, false)
  assert.equal(state.setReplacement('delonghi-coffee', '12', winners).ok, true)
  assert.equal(state.validateReplacement('rm-williams', '13', winners).ok, false)
  assert.equal(state.validateReplacement('amazon', '66', winners).ok, false)
})

test('John awards are separate and do not remove a person from Fast 7 eligibility', () => {
  const state = make()
  const originals = { ...winners, 'john-philp-1': '11' }
  state.confirmDecision('amazon', 'enter', originals)
  assert.equal(state.setReplacement('amazon', '11', originals).ok, true)
})

test('replacement winners automatically keep their prize and cannot change it or enter the Grand Prize', () => {
  const state = reviewed({ amazon: 'enter' })
  state.setReplacement('amazon', '11', winners)
  const before = state.getSnapshot()
  assert.equal(state.setReplacement('amazon', '12', winners).ok, false)
  assert.equal(state.clearReplacement('amazon').ok, false)
  assert.equal(state.setReplacement('amazon', '11', winners).ok, true)
  assert.equal(state.confirmDecision('amazon', 'enter', { ...winners, amazon: '11' }).ok, false)
  const restored = make(before)
  assert.equal(restored.lock(winners).ok, true)
  assert.equal(restored.validateGrand('11', winners).ok, false)
  assert.deepEqual(restored.getEntries(), [{ prizeId: 'amazon', number: '01' }])
})

test('locking requires all seven distinct originals, all decisions and all immediate redraws', () => {
  const state = make()
  assert.equal(state.lock({}).ok, false)
  assert.equal(state.lock({ ...winners, 'delonghi-coffee': '99' }).ok, false)
  assert.equal(state.lock({ ...winners, 'delonghi-coffee': '01' }).ok, false)
  assert.equal(state.lock(winners).ok, false)
  const risk = reviewed({ amazon: 'enter' })
  assert.equal(risk.lock(winners).ok, false)
  risk.setReplacement('amazon', '11', winners)
  assert.equal(risk.lock(winners).ok, true)
  assert.equal(risk.reconcile({ ...winners, amazon: '12' }).ok, false)
  assert.equal(risk.unlock().ok, false)
})

test('snapshots keep independent copies of original history, decisions and final awards', () => {
  const state = completed()
  const snapshot = state.getSnapshot()
  snapshot.selections.amazon = '21'
  snapshot.decisions.amazon.choice = 'keep'
  snapshot.originalWinners.amazon = '21'
  snapshot.replacements.amazon = '21'
  assert.deepEqual(state.getEntries(), [{ prizeId: 'amazon', number: '01' }])
  assert.equal(state.getSnapshot().replacements.amazon, '11')
  assert.equal(state.getSnapshot().originalWinners.amazon, '01')
})

test('grand-prize draw requires the locked risk shortlist and completed redraws', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  assert.equal(state.validateGrand('01', winners).ok, false)
  state.setReplacement('amazon', '11', winners)
  state.setReplacement('delonghi-coffee', '12', winners)
  state.lock(winners)
  for (const value of ['02', '07', '11', '12', '66']) assert.equal(state.validateGrand(value, winners).ok, false)
  assert.equal(state.setGrand('1', winners).ok, true)
  assert.equal(state.getSnapshot().grandWinner, '01')
})

test('nobody risking a prize produces no Grand Prize draw', () => {
  const state = reviewed()
  assert.equal(state.lock(winners).ok, true)
  assert.deepEqual(state.returnedPrizes(), [])
  assert.equal(state.validateGrand('01', winners).ok, false)
})

test('immediate redraws and forfeits survive JSON persistence before locking', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  state.setReplacement('amazon', '11', winners)
  state.setReplacement('delonghi-coffee', '12', winners)
  const snapshot = state.getSnapshot()
  const restored = make(JSON.parse(JSON.stringify(snapshot)))
  assert.deepEqual(restored.getSnapshot(), snapshot)
  assert.equal(restored.isLocked(), false)
  assert.deepEqual(restored.getEntries(), [{ prizeId: 'amazon', number: '01' }])
  assert.equal(restored.lock(winners).ok, true)
  assert.equal(restored.getSnapshot().decisions['delonghi-coffee'].choice, 'forfeit')
})

test('completed draw survives persistence and reset clears every recorded opportunity', () => {
  const snapshot = completed().getSnapshot()
  const restored = make(JSON.parse(JSON.stringify(snapshot)))
  assert.deepEqual(restored.getSnapshot(), snapshot)
  restored.reset()
  assert.deepEqual(restored.getSnapshot(), make().getSnapshot())
  assert.equal(restored.confirmDecision('amazon', 'keep', winners).ok, true)
})

test('legacy locked version-one saves infer final decisions and preserve awards', () => {
  const restored = make({ version: 1, locked: true, originalWinners: winners,
    selections: { amazon: '01' }, replacements: { amazon: '11' }, grandWinner: '01' })
  assert.equal(restored.isLocked(), true)
  assert.equal(restored.getSnapshot().decisions.amazon.choice, 'enter')
  assert.equal(restored.getSnapshot().decisions['rm-williams'].choice, 'keep')
  assert.equal(restored.getSnapshot().grandWinner, '01')
})

test('corrupt saves cannot create dangling replacements or a Grand Prize winner', () => {
  assert.deepEqual(make({ version: 99, selections: {} }).getSnapshot(), make().getSnapshot())
  const snapshot = completed().getSnapshot()
  const stale = make({ ...snapshot, originalWinners: { ...winners, amazon: '21' } })
  assert.deepEqual(stale.getSnapshot(), make().getSnapshot())
  const corrupt = make({ ...snapshot, replacements: { amazon: '01', 'rm-williams': '11' } })
  assert.deepEqual(corrupt.getSnapshot().replacements, {})
  assert.equal(corrupt.getSnapshot().grandWinner, null)
  const orphan = make({ version: 1, selections: { amazon: '01' }, replacements: { amazon: '11' }, grandWinner: '01' })
  assert.deepEqual(orphan.getEntries(winners), [])
  assert.deepEqual(orphan.getSnapshot().replacements, {})
  assert.equal(orphan.getSnapshot().grandWinner, null)
})

test('duplicate saved replacements retain one valid award and refuse the final draw', () => {
  const state = reviewed({ amazon: 'enter', 'delonghi-coffee': 'forfeit' })
  const restored = make({ ...state.getSnapshot(), replacements: { amazon: '11', 'delonghi-coffee': '11' }, grandWinner: '01' })
  assert.deepEqual(restored.getSnapshot().replacements, { amazon: '11' })
  assert.equal(restored.lock(winners).ok, false)
  assert.equal(restored.getSnapshot().grandWinner, null)
})
