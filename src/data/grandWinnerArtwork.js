// Keep the approved celebration in independent layers around the live winner.
const baseUrl = import.meta.env?.BASE_URL ?? '/'
const artworkUrl = (file) => `${baseUrl}illustrations/grand-prize-winner/${file}`

export const grandWinnerBackgroundUrl = artworkUrl('celebration-stage.png')
export const grandWinnerGreetingUrl = artworkUrl('congratulations-card.png')
export const grandWinnerFrameArtwork = {
  letters: { url: artworkUrl('gold-winner-letters.png'), width: 2172, height: 724, crop: [56, 100, 2066, 526] },
  balloons: { url: artworkUrl('gold-balloon-cluster.png'), width: 1024, height: 1536, crop: [57, 30, 905, 1490] },
}

export const grandWinnerAssetUrls = [grandWinnerBackgroundUrl, grandWinnerGreetingUrl,
  ...Object.values(grandWinnerFrameArtwork).map(({ url }) => url)]
