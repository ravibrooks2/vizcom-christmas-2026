import { useRef } from 'react'
import { redrawArtwork } from '../../../data/redrawArtwork.js'
import { useRedrawArtworkMotion } from '../hooks/useRedrawArtworkMotion.js'

/** A fixed slide heading stays above the independently animated prize card. */
export function RedrawArtwork() {
  const rootRef = useRef(null)
  useRedrawArtworkMotion(rootRef)
  return <div ref={rootRef} className="redraw-artwork">
    <img className="redraw-artwork-arrow redraw-artwork-arrow--left"
      src={`${import.meta.env.BASE_URL}${redrawArtwork.arrow}`}
      alt="" aria-hidden="true" draggable={false} decoding="async" />
    <img className="redraw-artwork-title"
      src={`${import.meta.env.BASE_URL}${redrawArtwork.title}`}
      alt="Redraw" draggable={false} decoding="async" />
    <img className="redraw-artwork-arrow redraw-artwork-arrow--right"
      src={`${import.meta.env.BASE_URL}${redrawArtwork.arrow}`}
      alt="" aria-hidden="true" draggable={false} decoding="async" />
  </div>
}
