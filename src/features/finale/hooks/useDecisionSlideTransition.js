import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { createDecisionTransitionDispatcher } from './decisionSlideTransition.js'

/** All presentation inputs share one transition controller and one live countdown. */
export function useDecisionSlideTransition({ state, slide, dispatch }) {
  const latest = useRef({ state, slide, dispatch })
  const controller = useRef(null)
  if (!controller.current) controller.current = createDecisionTransitionDispatcher({
    getContext: () => latest.current,
    dispatch: (action) => latest.current.dispatch(action),
    commit: (update) => flushSync(update),
  })
  useLayoutEffect(() => {
    latest.current = { state, slide, dispatch }
    const round = state.decisionRounds?.[slide.prizeId || slide.id]
    if (!round?.running || state.holdingMode || state.dialog || state.winnerEntryPending || state.winnerDockPending || state.winnerReveal) {
      controller.current.cancel({ flushTicks: false })
    }
  }, [state, slide, dispatch])
  useEffect(() => () => controller.current.cancel({ flushTicks: false }), [])
  return useCallback((action) => controller.current.dispatch(action), [])
}
