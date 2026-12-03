export function getPrizeSpotlightPose(card, content, slide) {
  const bounds = slide.getBoundingClientRect()
  const contentBounds = content.getBoundingClientRect()
  const scale = contentBounds.width / content.offsetWidth
  if (!scale || !card.offsetWidth || !card.offsetHeight) return null

  const heading = content.querySelector('.slide-heading')?.getBoundingClientRect()
  const shortlist = content.querySelector('.finale-shortlist.in')?.getBoundingClientRect()
  const padding = 32 * scale
  const top = Math.max(bounds.top + padding, (heading?.bottom ?? bounds.top) + padding)
  const bottom = Math.min(bounds.bottom - padding, shortlist ? shortlist.top - padding : Infinity)
  const availableHeight = Math.max(1, bottom - top)
  const enlargement = Math.min(1.5,
    bounds.width * 0.92 / (card.offsetWidth * scale),
    availableHeight / (card.offsetHeight * scale))

  return {
    x: (bounds.left + bounds.width / 2 - contentBounds.left) / scale - card.offsetLeft - card.offsetWidth / 2,
    y: (top + availableHeight / 2 - contentBounds.top) / scale - card.offsetTop - card.offsetHeight / 2,
    scale: enlargement,
  }
}

/** The visible card rectangle after its centre-origin spotlight transform. */
export function getPrizeSpotlightRect(card, content, slide) {
  const pose = getPrizeSpotlightPose(card, content, slide)
  if (!pose) return null
  const contentBounds = content.getBoundingClientRect()
  const scale = contentBounds.width / content.offsetWidth
  const width = card.offsetWidth * scale * pose.scale
  const height = card.offsetHeight * scale * pose.scale
  const centerX = contentBounds.left + (card.offsetLeft + card.offsetWidth / 2 + pose.x) * scale
  const centerY = contentBounds.top + (card.offsetTop + card.offsetHeight / 2 + pose.y) * scale
  const left = centerX - width / 2
  const top = centerY - height / 2
  return { left, top, width, height, bottom: top + height, right: left + width }
}
