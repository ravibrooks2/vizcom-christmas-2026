// Follow the existing gallery's outside cards clockwise, then its centre.
const clockwisePrizeIds = [
  'rm-williams', 'mandoon-estate', 'barbaro-butchers', 'the-iconic',
  'coles-myer', 'amazon', 'delonghi-coffee',
]

/** Reveal order is independent of DOM order, which owns the gallery layout. */
export function getPrizeGalleryRevealOrder(prizes) {
  const available = new Set(prizes.map(({ id }) => id))
  return [
    ...clockwisePrizeIds.filter((id) => available.has(id)),
    ...prizes.filter(({ id }) => !clockwisePrizeIds.includes(id)).map(({ id }) => id),
  ]
}
