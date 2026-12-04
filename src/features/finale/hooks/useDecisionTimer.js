import { useEffect } from 'react'
import { decisionViewFor } from '../model/winnerDecision.js'

// Count visible, active elapsed time rather than assuming interval callbacks are punctual.
export function scheduleDecisionTimer({
  onElapsed,
  visibility = document,
  now = () => performance.now(),
  schedule = (callback, delay) => setTimeout(callback, delay),
  cancel = (handle) => clearTimeout(handle),
  intervalMs = 250,
}) {
  let timer = null
  let stopped = false
  let previous = now()
  const clear = () => {
    if (timer !== null) cancel(timer)
    timer = null
  }
  const tick = () => {
    timer = null
    if (stopped || visibility.hidden) return
    const current = now()
    const elapsedMs = Math.max(0, current - previous)
    previous = current
    if (elapsedMs) onElapsed(elapsedMs)
    if (!stopped && !visibility.hidden) timer = schedule(tick, intervalMs)
  }
  const syncVisibility = () => {
    clear()
    previous = now()
    if (!stopped && !visibility.hidden) timer = schedule(tick, intervalMs)
  }
  visibility.addEventListener('visibilitychange', syncVisibility)
  syncVisibility()
  return () => {
    stopped = true
    clear()
    visibility.removeEventListener('visibilitychange', syncVisibility)
  }
}

export function useDecisionTimer({ state, slide, dispatch }) {
  const decision = decisionViewFor(state, slide)
  const round = decision ? state.decisionRounds?.[decision.prizeId] : null
  const token = round?.token
  const running = Boolean(round?.running)
  const blocked = Boolean(state.holdingMode || state.dialog || state.winnerEntryPending || state.winnerDockPending || state.winnerReveal)
  useEffect(() => {
    if (!running || !token || blocked) return
    return scheduleDecisionTimer({ onElapsed: (elapsedMs) => {
      dispatch({ type: 'TICK_DECISION_TIMER', expectedTimer: token, elapsedMs })
    } })
  }, [dispatch, token, running, blocked])
}
