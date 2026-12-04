import { WINNER_SLIDE_DURATION_MS } from '../model/winnerDecision.js'

/** Manual Next and the automatic boundary share the same portrait-to-choice handoff. */
export function shouldTransitionToDecision({ state, slide, action, elapsedMs = action?.elapsedMs, expectedTimer = action?.expectedTimer }) {
  const round = state.decisionRounds?.[slide.id]
  const eligible = slide.type === 'prize' && !slide.redrawOf && !slide.isGrand && state.beat === 3 &&
    !state.holdingMode && !state.dialog && !state.winnerEntryPending && !state.winnerDockPending &&
    !state.winnerReveal && !state.finale.locked && !state.finale.decisions?.[slide.id] &&
    round?.running && round.token && round.number && round.number === state.winners[slide.id] && round.remainingMs > 0
  if (!eligible) return false
  if (action?.type === 'NEXT') return true
  if (action && action.type !== 'TICK_DECISION_TIMER') return false
  return Boolean(round.running && round.token && round.token === expectedTimer &&
    Number.isFinite(elapsedMs) && elapsedMs > 0 &&
    elapsedMs >= (round.winnerSlideRemainingMs ?? WINNER_SLIDE_DURATION_MS) && elapsedMs < round.remainingMs)
}

const transitionOwners = new WeakMap()

/** A failed visual enhancement must never prevent the underlying slide change. */
export function startDecisionSlideTransition(update, {
  document: doc = document,
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches,
} = {}) {
  let updated = false
  const updateOnce = () => {
    if (updated) return
    updated = true
    update()
  }
  if (reduceMotion || doc.hidden || typeof doc.startViewTransition !== 'function') {
    updateOnce()
    return null
  }
  const root = doc.documentElement
  const owner = {}
  transitionOwners.set(doc, owner)
  const cleanup = () => {
    if (transitionOwners.get(doc) !== owner) return
    transitionOwners.delete(doc)
    root.classList.remove('decision-slide-transition')
  }
  root.classList.add('decision-slide-transition')
  try {
    const transition = doc.startViewTransition(updateOnce)
    // Animation readiness can reject when a tab hides; the state update still runs.
    transition.ready.catch(() => {})
    transition.finished.then(cleanup, cleanup)
    return transition
  } catch {
    cleanup()
    updateOnce()
    return null
  }
}

/** Serialize the visual handoff while preserving timer ticks and presenter input. */
export function createDecisionTransitionDispatcher({
  getContext, dispatch, commit = (update) => update(), startTransition = startDecisionSlideTransition,
}) {
  let pending = null
  let active = null

  function cancel({ flushTicks = true } = {}) {
    const cancelled = pending
    pending = null
    active?.skipTransition()
    active = null
    if (flushTicks && cancelled?.ticks.length) commit(() => cancelled.ticks.forEach(dispatch))
  }

  function send(action) {
    if (pending) {
      // Repeated advance keys must not enqueue a second navigation.
      if (action.type === 'NEXT') return
      if (action.type === 'TICK_DECISION_TIMER') {
        pending.ticks.push(action)
        return
      }
      cancel()
    }
    const context = getContext()
    if (!shouldTransitionToDecision({ ...context, action })) {
      if (active && action.type !== 'TICK_DECISION_TIMER') cancel()
      dispatch(action)
      return
    }
    cancel()
    const request = { ...context, ticks: [], number: context.state.winners[context.slide.id] }
    pending = request
    const transition = startTransition(() => {
      if (pending !== request) return
      pending = null
      const latest = getContext()
      if (latest.slide.id !== request.slide.id || latest.state.winners[request.slide.id] !== request.number ||
        latest.state.decisionRounds?.[request.slide.id]?.token !== request.state.decisionRounds?.[request.slide.id]?.token ||
        !shouldTransitionToDecision({ ...latest, action })) return
      commit(() => {
        dispatch(action)
        request.ticks.forEach(dispatch)
      })
    })
    active = transition
    const clear = () => { if (active === transition) active = null }
    transition?.finished.then(clear, clear)
  }

  return { dispatch: send, cancel }
}
