export const INTERMISSION_DURATION_MS = 20 * 60 * 1000

/** The break uses a wall-clock deadline, including time spent away from the tab. */
export function intermissionRemainingMs(endsAt, nowMs) {
  if (endsAt === null || endsAt === undefined) return INTERMISSION_DURATION_MS
  return Math.min(INTERMISSION_DURATION_MS, Math.max(0, endsAt - nowMs))
}

export function formatIntermissionCountdown(remainingMs = INTERMISSION_DURATION_MS) {
  const seconds = Math.ceil(Math.max(0, Number.isFinite(remainingMs) ? remainingMs : 0) / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
