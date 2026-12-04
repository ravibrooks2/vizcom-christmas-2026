import { contestants } from '../../../data/contestants.js'
import { decisionPhotoFrameArtwork } from '../../../data/decisionPhotoFrameArtwork.js'
import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'

/** Keep the selected contestant's full image inside the frame's clear opening. */
export function DecisionPortrait({ number }) {
  const { file, width, height, aperture } = decisionPhotoFrameArtwork
  const [left, top, openingWidth, openingHeight] = aperture
  const name = contestants[number] || 'Your contestant'

  return <figure className="game-decision-portrait" aria-label={`Selected contestant: ${name}`}
    style={{ aspectRatio: `${width} / ${height}` }}>
    <div className="game-decision-portrait-opening" style={{
      left: `${100 * left / width}%`, top: `${100 * top / height}%`,
      width: `${100 * openingWidth / width}%`, height: `${100 * openingHeight / height}%`,
    }}>
      <WinnerPortrait number={number} className="game-decision-portrait-image" />
    </div>
    <img className="game-decision-portrait-frame"
      src={`${import.meta.env.BASE_URL}illustrations/decision/${file}`}
      width={width} height={height} alt="" aria-hidden="true" draggable={false} decoding="async" />
  </figure>
}
