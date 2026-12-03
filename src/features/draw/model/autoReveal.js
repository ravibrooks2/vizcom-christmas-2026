export const AUTO_REVEAL_DELAY_MS = 1200

// Prize slides bundle their heading and artwork entrance; only other text uses a timer.
const textRevealBeats = {
  intro: [1, 2], // Heading, then caption.
}

export function nextAutoRevealBeat(slide, beat) {
  if (!Number.isInteger(beat) || beat < 0) return null
  const nextBeat = beat + 1
  return nextBeat <= slide.lastBeat && textRevealBeats[slide.type]?.includes(nextBeat)
    ? nextBeat
    : null
}

export function autoRevealSource(slide, beat) {
  if (nextAutoRevealBeat(slide, beat) === null) return null
  return 'timer'
}
