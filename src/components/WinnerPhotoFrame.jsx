import { WinnerPortrait } from './WinnerPortrait.jsx'
import { ImageExpandButton } from './ImageExpandButton.jsx'
import { winnerFrameArtwork } from '../data/winnerFrameArtwork.js'

function FrameArtwork({ artwork, position, mirrored = false }) {
  if (!artwork) return null
  const [left, top, width, height] = artwork.crop
  const cropLeft = mirrored ? artwork.width - left - width : left
  return <div className={`winner-photo-border winner-photo-border--${position}${mirrored ? ' is-mirrored' : ''}`}
    aria-hidden="true" style={{ aspectRatio: `${width} / ${height}`,
      '--art-left': `${-100 * cropLeft / width}%`, '--art-top': `${-100 * top / height}%`,
      '--art-width': `${100 * artwork.width / width}%` }}>
    <img src={artwork.url || `${import.meta.env.BASE_URL}illustrations/winner-frame/${artwork.file}`}
      width={artwork.width} height={artwork.height} alt="" draggable={false} decoding="async" />
  </div>
}

/** A reusable balloon celebration around each winner's complete illustration. */
export function WinnerPhotoFrame({ number, onExpand, artwork = winnerFrameArtwork }) {
  return <>
    <div className="winner-photo-surface">
      <WinnerPortrait number={number} className="winner-photo" />
      <ImageExpandButton label="Enlarge winner image" onExpand={onExpand} />
    </div>
    <FrameArtwork artwork={artwork.letters} position="letters" />
    <FrameArtwork artwork={artwork.balloons} position="upper-left" />
    <FrameArtwork artwork={artwork.balloons} position="lower-right" mirrored />
    <FrameArtwork artwork={artwork.streamers} position="streamers-left" />
    <FrameArtwork artwork={artwork.streamers} position="streamers-right" mirrored />
  </>
}
