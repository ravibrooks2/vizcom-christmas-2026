import { contestants } from '../data/contestants.js'
import { winnerPhotos, winnerPhotoFallback } from '../data/photos.js'

/** Uses a contestant's assigned portrait, then the shared photo and illustration. */
export function WinnerPortrait({ number, className = '', ...rest }) {
  const numberedPhoto = number ? winnerPhotos[number] : null
  const candidates = [...new Set([
    numberedPhoto,
    winnerPhotoFallback,
    `${import.meta.env.BASE_URL}photos/placeholder-01.svg`,
  ].filter(Boolean))]
  const source = candidates[0]

  function handleError(event) {
    const image = event.currentTarget
    const failedIndex = candidates.findIndex((candidate) => (
      new URL(candidate, window.location.href).href === image.src
    ))
    const fallback = candidates[failedIndex + 1]

    if (fallback && failedIndex >= 0) {
      image.src = fallback
      image.alt = 'Winner photo placeholder'
    } else {
      // Keep the winner's name readable even if every configured image is missing.
      image.hidden = true
    }
  }

  return (
    <img
      {...rest}
      key={`${number || 'placeholder'}:${source}`}
      className={className}
      src={source}
      alt={numberedPhoto ? `Photo of ${contestants[number]}` : 'Winner photo placeholder'}
      decoding="async"
      data-winner-number={number || undefined}
      onError={handleError}
    />
  )
}
