export const FINALE_OFFER_INTRO_DELAY_MS = 1800
export const FINALE_OFFER_FADE_SECONDS = 0.65
export const FINALE_OFFER_MOVE_SECONDS = 1.1

export function canAutoRevealFinaleOffer(slide, state) {
  return slide.id === 'finale-offer' && slide.type === 'offer' && state.beat === 0 &&
    !state.holdingMode && !state.dialog && !state.winnerEntryPending &&
    !state.winnerDockPending && !state.winnerReveal
}

// Keep the final layout in flow; convert screen geometry to its scaled canvas.
export function getFinaleOfferIntroPose(slide, content, heading, prize) {
  if (!slide || !content || !heading || !prize) return null
  const slideBounds = slide.getBoundingClientRect()
  const contentBounds = content.getBoundingClientRect()
  const dimensions = [slideBounds.width, slideBounds.height, contentBounds.width,
    content.offsetWidth, heading.offsetWidth, heading.offsetHeight, prize.offsetWidth, prize.offsetHeight]
  if (dimensions.some((value) => !Number.isFinite(value) || value <= 0)) return null
  const scale = contentBounds.width / content.offsetWidth
  const enlargement = Math.min(1.6,
    slideBounds.width * 0.88 / (heading.offsetWidth * scale),
    slideBounds.height * 0.7 / (heading.offsetHeight * scale))

  return {
    heading: {
      x: (slideBounds.left + slideBounds.width / 2 - contentBounds.left) / scale - heading.offsetLeft - heading.offsetWidth / 2,
      y: (slideBounds.top + slideBounds.height / 2 - contentBounds.top) / scale - heading.offsetTop - heading.offsetHeight / 2,
      scale: enlargement,
    },
    prizeY: Math.max(0, (slideBounds.bottom + 64 * scale - contentBounds.top) / scale - prize.offsetTop),
  }
}

/** Match the ordinary spotlight's screen rectangle, fitting the title above it. */
export function getFinaleOfferFinalPose(slide, content, heading, prize, target) {
  const fallback = { heading: { x: 0, y: 0, scale: 1 }, prize: { x: 0, y: 0, scale: 1 } }
  if (!target || !getFinaleOfferIntroPose(slide, content, heading, prize)) return fallback
  const bounds = slide.getBoundingClientRect()
  const contentBounds = content.getBoundingClientRect()
  const scale = contentBounds.width / content.offsetWidth
  const headingTop = bounds.top + 64 * scale
  const headingBottom = Math.max(headingTop + 1, target.top - 48 * scale)
  const headingHeight = headingBottom - headingTop
  const centerX = target.left + target.width / 2
  return {
    heading: {
      x: (centerX - contentBounds.left) / scale - heading.offsetLeft - heading.offsetWidth / 2,
      y: (headingTop + headingHeight / 2 - contentBounds.top) / scale - heading.offsetTop - heading.offsetHeight / 2,
      scale: Math.min(1, target.width * 0.88 / (heading.offsetWidth * scale),
        headingHeight / (heading.offsetHeight * scale)),
    },
    prize: {
      x: (centerX - contentBounds.left) / scale - prize.offsetLeft - prize.offsetWidth / 2,
      y: (target.top + target.height / 2 - contentBounds.top) / scale - prize.offsetTop - prize.offsetHeight / 2,
      scale: target.width / (prize.offsetWidth * scale),
    },
  }
}
