const artwork = (kind, file, fallback = false) => Object.freeze({
  kind,
  src: `illustrations/winner-errors/${file}`,
  width: 1536,
  height: 1024,
  fallback,
})

const numberOutOfRange = artwork('number-out-of-range', 'greg-error-01-brunette-waves.png')
const alreadyWonOriginal = artwork('already-won-original', 'greg-error-02-silver-mane.png')
const alreadyWonRedrawn = artwork('already-won-redrawn', 'greg-error-03-mullet.png')
const redrawOriginalWinner = artwork('redraw-original-winner', 'greg-error-04-bowl-cut.png')
const redrawReturnedWinner = artwork('redraw-returned-winner', 'greg-error-05-pompadour.png')
const ineligibleGrandEntrant = artwork('ineligible-grand-prize-entrant', 'greg-error-06-mohawk.png')
const fallbackArtwork = artwork('fallback', 'greg-error-fallback-brunette-waves.png', true)

const fixedMessages = new Map([
  ['enter a number from 01 to 65.', numberOutOfRange],
  ['this person already won an original prize. draw another number for the returned prize.', redrawOriginalWinner],
  ['this person already won a returned prize. draw another number.', redrawReturnedWinner],
  ['this person is not in the locked grand-prize draw. enter one of the displayed entrants.', ineligibleGrandEntrant],
])

/** Select fixed-copy art only for a known message; other errors need the blank bubble. */
export function winnerErrorArtworkFor(message) {
  if (typeof message !== 'string' || !message.trim()) return null
  const text = message.trim()
  const fixed = fixedMessages.get(text.toLowerCase())
  if (fixed) return fixed

  // Both templates include contestant names. Match the specific redraw first.
  if (/^.+ has already won a redrawn prize\. Draw another number\.$/i.test(text)) return alreadyWonRedrawn
  if (/^.+ has already won .+\. Draw another number\.$/i.test(text)) return alreadyWonOriginal

  return fallbackArtwork
}
