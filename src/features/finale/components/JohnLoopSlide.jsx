import { useRef } from 'react'
import { johnLoopArtwork } from '../../../data/johnLoopArtwork.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'
import { useJohnPoseLoop } from '../hooks/useJohnPoseLoop.js'

const assetUrl = (file) => `${import.meta.env.BASE_URL}illustrations/john-loop/${file}`

function FixedArtwork({ artwork, className }) {
  if (!artwork) return null
  return <img className={className} src={assetUrl(artwork.file)}
    width={artwork.width} height={artwork.height} alt="" aria-hidden="true" draggable={false} decoding="async"
    style={{
      '--john-fixed-left': artwork.left == null ? undefined : `${artwork.left}%`,
      '--john-fixed-bottom': artwork.bottom == null ? undefined : `${artwork.bottom}%`,
      '--john-fixed-height': artwork.heightPercent == null ? undefined : `${artwork.heightPercent}%`,
      '--john-fixed-width': artwork.widthPercent == null ? undefined : `${artwork.widthPercent}%`,
    }} />
}

function JohnPose({ artwork, index }) {
  const [left, top, width, height] = artwork.crop || [0, 0, artwork.width, artwork.height]
  return <div className="john-loop-pose" data-john-pose={artwork.id || index} aria-hidden="true"
    style={{
      '--john-pose-left': `${artwork.left ?? 23}%`,
      '--john-pose-bottom': `${artwork.bottom ?? 0}%`,
      '--john-pose-height': `${artwork.heightPercent ?? 95}%`,
      aspectRatio: `${width} / ${height}`,
      opacity: index === 0 ? 1 : 0,
      visibility: index === 0 ? 'visible' : 'hidden',
    }}>
    <img src={assetUrl(artwork.file)} width={artwork.width} height={artwork.height}
      alt="" draggable={false} decoding="async" style={{
        left: `${-100 * left / width}%`, top: `${-100 * top / height}%`,
        width: `${100 * artwork.width / width}%`,
      }} />
  </div>
}

/** A single manually advanced prize scene; only John's four poses dissolve. */
export function JohnLoopSlide({ slide, beat = 0, holding = false }) {
  const sceneRef = useRef(null)
  useJohnPoseLoop(sceneRef, {
    holding, identity: slide.id,
    poseDurationMs: johnLoopArtwork.poseDurationMs,
    fadeDurationMs: johnLoopArtwork.fadeDurationMs,
  })

  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-john-loop"
    title="JOHN’S CHRISTMAS GIVEAWAYS" ribbonEntrance>
    <div ref={sceneRef} className="john-loop-scene" role="img"
      aria-label="John in his Santa jacket presents fully wrapped Christmas gifts beside the tree, including one large, flat television-shaped present. The room and gifts stay in place while John changes pose.">
      <FixedArtwork artwork={johnLoopArtwork.tree} className="john-loop-fixed-tree" />
      <FixedArtwork artwork={johnLoopArtwork.props} className="john-loop-fixed-props" />
      <div className="john-loop-poses">
        {johnLoopArtwork.poses.map((artwork, index) => <JohnPose key={artwork.id || artwork.file} artwork={artwork} index={index} />)}
      </div>
    </div>
  </OpeningSlideLayout>
}
