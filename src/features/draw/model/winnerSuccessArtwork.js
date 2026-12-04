const artwork = (kind, file, message) => Object.freeze({
  kind, src: `illustrations/winner-success/${file}`, message, width: 1536, height: 1024,
})

export const winnerSuccessArtworks = Object.freeze([
  artwork('elvis-pompadour', 'greg-happy-01-elvis-pompadour.png', 'We have a winner!'),
  artwork('beatles-mop-top', 'greg-happy-02-beatles-mop-top.png', "That's your lucky number!"),
  artwork('ziggy-copper-shag', 'greg-happy-03-ziggy-copper-shag.png', "Go on, take a bow—you've won!"),
  artwork('nineties-curtains', 'greg-happy-04-nineties-curtains.png', "Now that's worth smiling about!"),
  artwork('fabio-golden-mane', 'greg-happy-05-fabio-golden-mane.png', 'Winner, winner—Christmas dinner!'),
  artwork('beckham-frosted-spikes', 'greg-happy-06-beckham-frosted-spikes.png', 'Well, look who got lucky!'),
  artwork('eighties-side-ponytail', 'greg-happy-07-eighties-side-ponytail.png', 'Merry Christmas, you lucky thing!'),
  artwork('country-silver-braids', 'greg-happy-08-country-silver-braids.png', 'Big cheers for our winner!'),
])

export const grandWinnerSuccessArtwork = artwork('grand-prize-rockstar-king',
  'greg-happy-09-grand-prize-rockstar-king.png', "You've won the Grand Prize!")

/** A stable reaction per number; only celebrate the current validated selection. */
export function winnerSuccessArtworkFor({ slide, value, validation, previewedValue, settling = false }) {
  const raw = String(value ?? '')
  if (!validation?.ok || !/^\d{1,2}$/.test(raw) || Number(raw) < 1 || Number(raw) > 65 ||
    (!settling && previewedValue !== raw)) return null
  return slide?.isGrand ? grandWinnerSuccessArtwork : winnerSuccessArtworks[(Number(raw) - 1) % winnerSuccessArtworks.length]
}
