import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { INTERMISSION_DURATION_MS, intermissionRemainingMs } from '../model/intermissionCountdown.js'

/** Hidden pages stop repainting, but returning catches up to the same deadline. */
export function scheduleIntermissionCountdown({
  endsAt,
  onRemaining,
  visibility = document,
  now = () => Date.now(),
  schedule = (callback, delay) => setTimeout(callback, delay),
  cancel = (handle) => clearTimeout(handle),
  intervalMs = 250,
}) {
  let timer = null
  let stopped = false
  let previousSeconds = null
  const clear = () => {
    if (timer !== null) cancel(timer)
    timer = null
  }
  const tick = () => {
    timer = null
    if (stopped) return
    const remainingMs = intermissionRemainingMs(endsAt, now())
    const seconds = Math.ceil(remainingMs / 1000)
    if (seconds !== previousSeconds) {
      previousSeconds = seconds
      onRemaining(remainingMs)
    }
    if (!stopped && remainingMs > 0 && !visibility.hidden) timer = schedule(tick, intervalMs)
  }
  const sync = () => {
    clear()
    tick()
  }
  visibility.addEventListener('visibilitychange', sync)
  sync()
  return () => {
    stopped = true
    clear()
    visibility.removeEventListener('visibilitychange', sync)
  }
}

function countdownStore(endsAt) {
  let remainingMs = INTERMISSION_DURATION_MS
  let stop = null
  const listeners = new Set()
  return {
    getSnapshot: () => remainingMs,
    subscribe(listener) {
      listeners.add(listener)
      if (!stop && endsAt !== null) {
        stop = scheduleIntermissionCountdown({ endsAt, onRemaining(next) {
          remainingMs = next
          for (const notify of listeners) notify()
        } })
      }
      return () => {
        listeners.delete(listener)
        if (!listeners.size) {
          stop?.()
          stop = null
        }
      }
    },
  }
}

/** One deadline survives slide reveals, navigation and both holding modes. */
export function useIntermissionCountdown({ state, slide, dispatch }) {
  const endsAt = state.intermissionEndsAt ?? null
  const isIntermission = slide.id === 'intermission'
  useEffect(() => {
    if (isIntermission && endsAt === null) {
      dispatch({ type: 'START_INTERMISSION_COUNTDOWN', nowMs: Date.now() })
    }
  }, [dispatch, isIntermission, endsAt])
  const store = useMemo(() => countdownStore(endsAt), [endsAt])
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
