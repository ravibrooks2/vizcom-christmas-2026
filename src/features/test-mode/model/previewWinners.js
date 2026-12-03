import { contestants } from '../../../data/contestants.js'
import { prizes } from '../../../data/prizes.js'

// Sample without replacement, stopping at the $450 original prize.
export function createPreviewWinners(random = Math.random) {
  const available = Object.keys(contestants)
  const lastPrizeIndex = prizes.findIndex(({ value }) => value === 450)
  return Object.fromEntries(prizes.slice(0, lastPrizeIndex + 1).map(({ id }) => {
    const index = Math.floor(random() * available.length)
    return [id, available.splice(index, 1)[0]]
  }))
}
