import { winnerPortraitSources } from '../features/draw/model/winnerPortrait.js'

/** Only the assigned portrait can represent a contestant; missing photos show their name. */
export function WinnerPortrait({ number, className = '', ...rest }) {
  const { photo, source, alt, fallback, fallbackAlt } = winnerPortraitSources(number)

  function handleError(event) {
    const image = event.currentTarget
    if (image.getAttribute('src') !== fallback) {
      image.src = fallback
      image.alt = fallbackAlt
      image.dataset.photoUnavailable = 'true'
    } else {
      // A failed name card must not start another image-error loop.
      image.hidden = true
    }
  }

  return (
    <img
      {...rest}
      key={`${number || 'placeholder'}:${source}`}
      className={className}
      src={source}
      alt={alt}
      decoding="async"
      data-winner-number={number || undefined}
      data-photo-unavailable={photo ? undefined : 'true'}
      onError={handleError}
    />
  )
}
