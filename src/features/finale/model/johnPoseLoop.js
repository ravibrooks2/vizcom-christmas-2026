export const JOHN_POSE_DURATION_MS = 6000
export const JOHN_POSE_FADE_MS = 700

const positive = (value, fallback) => Number.isFinite(value) && value > 0 ? value : fallback

/** Each interval holds one pose, then dissolves into its successor at the end. */
export function johnPoseFrame(elapsedMs, poseCount, {
  poseDurationMs = JOHN_POSE_DURATION_MS,
  fadeDurationMs = JOHN_POSE_FADE_MS,
} = {}) {
  const count = Math.max(1, Math.floor(positive(poseCount, 1)))
  const duration = positive(poseDurationMs, JOHN_POSE_DURATION_MS)
  const fade = Math.min(duration, Math.max(0, Number.isFinite(fadeDurationMs) ? fadeDurationMs : JOHN_POSE_FADE_MS))
  const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0)
  const cycleMs = duration * count
  const phaseMs = elapsed % cycleMs
  const current = Math.floor(phaseMs / duration)
  const next = (current + 1) % count
  const progress = count > 1 && fade > 0
    ? Math.max(0, Math.min(1, (phaseMs % duration - (duration - fade)) / fade)) : 0
  return {
    current,
    next,
    progress,
    opacities: Array.from({ length: count }, (_, index) =>
      index === current ? 1 - progress : index === next ? progress : 0),
  }
}

/** Advance only while enabled; resuming starts a fresh time sample, never catch-up. */
export function createJohnPoseClock({ now, requestFrame, cancelFrame, onFrame }) {
  let elapsedMs = 0
  let lastAt = null
  let frame = null
  let running = false
  let disposed = false

  function sample() {
    const timestamp = now()
    if (Number.isFinite(timestamp)) {
      if (lastAt !== null) elapsedMs += Math.max(0, timestamp - lastAt)
      lastAt = timestamp
    }
    onFrame(elapsedMs)
  }

  function tick() {
    frame = null
    if (!running || disposed) return
    sample()
    if (running && !disposed) frame = requestFrame(tick)
  }

  function setRunning(enabled) {
    const next = Boolean(enabled) && !disposed
    if (next === running) return
    if (!next) {
      if (running) sample()
      running = false
      lastAt = null
      if (frame !== null) cancelFrame(frame)
      frame = null
      return
    }
    running = true
    lastAt = now()
    onFrame(elapsedMs)
    frame = requestFrame(tick)
  }

  function reset() {
    if (disposed) return
    elapsedMs = 0
    lastAt = running ? now() : null
    onFrame(elapsedMs)
  }

  function dispose() {
    disposed = true
    running = false
    if (frame !== null) cancelFrame(frame)
    frame = null
    lastAt = null
  }

  return { setRunning, reset, dispose }
}
