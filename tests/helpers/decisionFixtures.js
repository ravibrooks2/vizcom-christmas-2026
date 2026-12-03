import { prizes } from '../../src/data/prizes.js'

// Arrange an already reviewed draw when a test is about later award rules.
export function confirmedSavedDraw(winners, selections = {}, overrides = {}) {
  return {
    winners,
    finale: {
      version: 1,
      selections,
      decisions: Object.fromEntries(prizes.flatMap(({ id }) => winners[id]
        ? [[id, { number: winners[id], choice: selections[id] ? 'enter' : 'keep' }]] : [])),
      locked: false,
      originalWinners: { ...winners },
      replacements: {},
      grandWinner: null,
      ...overrides,
    },
  }
}
