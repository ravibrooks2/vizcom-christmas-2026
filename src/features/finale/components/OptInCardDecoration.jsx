import { useRef } from 'react'
import { optInDecorations } from '../../../data/optInDecorations.js'
import { useOptInDecorationMotion } from '../hooks/useOptInDecorationMotion.js'

/** Independently positioned stickers leave the winner's name and prize clear. */
export function OptInCardDecoration({ selected = true, holding = false, onExited }) {
  const rootRef = useRef(null)
  useOptInDecorationMotion(rootRef, { selected, holding, onExited })
  return (
    <span ref={rootRef} className="opt-in-card-decoration" aria-hidden="true">
      {optInDecorations.map(({ placement, src, width, height }) => (
        <img key={placement} className={`opt-in-sticker opt-in-sticker--${placement}`}
          data-opt-in-sticker={placement}
          src={src} width={width} height={height}
          alt="" draggable={false} decoding="async" />
      ))}
    </span>
  )
}
