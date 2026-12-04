import { prizes } from '../../../data/prizes.js'

export const DECISION_DURATION_MS = 30_000
export const WINNER_SLIDE_DURATION_MS = 7_000

export function confirmedDecisionFor(state, prizeId) {
  const decision = state.finale.decisions?.[prizeId]
  return decision && decision.number === state.winners[prizeId] && ['keep', 'enter', 'forfeit'].includes(decision.choice)
    ? decision : null
}

export function decisionRoundFor(state, prizeId) {
  const number = state.winners[prizeId]
  const previous = state.decisionRounds?.[prizeId]
  if (previous && previous.number === number) return previous
  const confirmed = confirmedDecisionFor(state, prizeId)
  return {
    number,
    optionsVisible: true,
    choice: confirmed?.choice ?? null,
    remainingMs: DECISION_DURATION_MS,
    winnerSlideRemainingMs: WINNER_SLIDE_DURATION_MS,
    running: false,
    token: null,
  }
}

export function decisionViewFor(state, slide) {
  const candidate = slide.type === 'prize' && !slide.redrawOf && !slide.isGrand && state.beat === 3
  if (!candidate && !['decision', 'outcome'].includes(slide.type)) return null
  const prize = prizes.find(({ id }) => id === (candidate ? slide.id : slide.prizeId))
  if (!prize || !state.winners[prize.id]) return null
  const round = decisionRoundFor(state, prize.id)
  const saved = confirmedDecisionFor(state, prize.id)
  const confirmed = Boolean(saved)
  const remainingMs = saved?.choice === 'forfeit' ? 0 : round.remainingMs
  return {
    prize,
    prizeId: prize.id,
    number: state.winners[prize.id],
    optionsVisible: round.optionsVisible || confirmed,
    choice: confirmed ? saved.choice : round.choice,
    confirmed,
    remainingMs,
    running: round.running && !confirmed,
    expired: remainingMs <= 0,
  }
}

export function pauseDecisionRounds(state) {
  return Object.fromEntries(Object.entries(state.decisionRounds ?? {}).map(([id, round]) => [
    id, round.running || round.token ? { ...round, running: false, token: null } : round,
  ]))
}

export function reconcileDecisionRounds(state, winners) {
  return Object.fromEntries(Object.entries(state.decisionRounds ?? {})
    .filter(([id, round]) => round.number === winners[id]))
}
