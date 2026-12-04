import { useRef } from 'react'
import { openingRulesArtwork } from '../../../data/openingRulesArtwork.js'
import { useSingleLineHeading } from '../../../hooks/useSingleLineHeading.js'
import { useFinaleAnticipationMotion } from '../hooks/useFinaleAnticipationMotion.js'

/** A presenter-controlled pause before the Grand Prize is revealed. */
export function FinaleAnticipationSlide({ slide, holding = false }) {
  const rootRef = useRef(null)
  const headingRef = useRef(null)
  const heading = slide.heading.join(' ')
  const artwork = openingRulesArtwork.finaleAnticipation
  useSingleLineHeading(headingRef, heading)
  useFinaleAnticipationMotion(rootRef, holding)

  return <div ref={rootRef} className="slide-content finale-anticipation-content">
    <h2 ref={headingRef} id={`${slide.id}-heading`} className="finale-anticipation-heading">{heading}</h2>
    <figure className="finale-anticipation-artwork" style={{ '--finale-anticipation-art-ratio': artwork.width / artwork.height }}>
      <img src={`${import.meta.env.BASE_URL}illustrations/opening-rules/${artwork.file}`}
        width={artwork.width} height={artwork.height} draggable={false} decoding="async"
        alt="Matt and a mature stag have muscular athletic builds in fitted black formal suits. Matt wears a three-piece suit and round glasses; the stag wears a tuxedo with emerald lapels and holds a golden horseshoe." />
    </figure>
  </div>
}
