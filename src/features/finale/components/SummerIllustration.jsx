import { summerDrawArtwork } from '../../../data/summerDrawArtwork.js'

/** Crop transparent source margins without altering the generated PNG's alpha. */
export function SummerIllustration({ artwork, className = '' }) {
  const asset = summerDrawArtwork[artwork]
  if (!asset) return null
  const [left, top, width, height] = asset.crop || [0, 0, asset.width, asset.height]
  return <span className={`summer-illustration ${className}`} aria-hidden="true"
    style={{ aspectRatio: `${width} / ${height}`, '--summer-art-ratio': width / height,
      '--summer-art-left': `${-100 * left / width}%`,
      '--summer-art-top': `${-100 * top / height}%`,
      '--summer-art-width': `${100 * asset.width / width}%` }}>
    <img src={asset.src || `${import.meta.env.BASE_URL}illustrations/summer-draw/${asset.file}`}
      width={asset.width} height={asset.height} alt="" draggable={false} decoding="async" />
  </span>
}

export function SummerSceneCorners() {
  return <span className="summer-scene-corners" aria-hidden="true">
    <SummerIllustration artwork="summerCorner" className="summer-scene-corner summer-scene-corner--left" />
    <SummerIllustration artwork="summerCorner" className="summer-scene-corner summer-scene-corner--right" />
  </span>
}

export function SummerSlideHeader({ id, title, subtitle, className = '' }) {
  return <header className={`summer-slide-header ${className}`}>
    <h2 id={id} className="summer-slide-title">{title}</h2>
    {subtitle && <p className="summer-slide-subtitle">{subtitle}</p>}
  </header>
}
