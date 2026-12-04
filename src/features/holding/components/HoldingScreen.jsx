import { useLayoutEffect, useRef } from 'react'
import { useSingleLineHeading } from '../../../hooks/useSingleLineHeading.js'
import { IntermissionMessage, IntermissionDecorations } from '../../draw/components/IntermissionSlide.jsx'
import { useHoldingSlideshow } from '../hooks/useHoldingSlideshow.js'

export function HoldingScreen({ mode, textHidden, onResume, onNext, intermissionSlide, remainingMs }) {
  const screenRef = useRef(null)
  const headingRef = useRef(null)
  const heading = 'Vizcom Christmas Celebrations 2026'
  useSingleLineHeading(headingRef, intermissionSlide ? null : heading)
  // The break keeps its refreshments scene; other pauses show no illustrations.
  const showPhotos = !intermissionSlide && mode === 'photos'
  const { layers, current, status } = useHoldingSlideshow(showPhotos ? 'photos' : null)

  useLayoutEffect(() => {
    const screen = screenRef.current
    if (document.activeElement?.closest('[data-test-controls]')) return
    // Move focus out of the hidden deck, or away from controls when text is hidden.
    if (mode && (textHidden || !screen.contains(document.activeElement))) {
      screen.focus({ preventScroll: true })
    }
  }, [mode, textHidden])

  return (
    <section
      ref={screenRef}
      id="holding"
      tabIndex={-1}
      className={`holding-screen${intermissionSlide ? ' is-intermission' : ''}${textHidden ? ' text-hidden' : ''}`}
      data-slideshow={intermissionSlide ? 'intermission' : showPhotos ? 'photos' : 'pause'}
      aria-labelledby="holding-heading"
      aria-hidden={!mode}
      hidden={!mode}
    >
      {showPhotos && <div className="holding-slideshow" aria-hidden="true">
        {layers.map((source, index) => (
          <img
            key={index}
            className={`holding-photo${source && current === index ? ' is-current' : ''}`}
            src={source || undefined}
            alt=""
            decoding="async"
          />
        ))}
      </div>}
      {intermissionSlide ? <>
        <IntermissionDecorations includeBackground />
        <div className="intermission-holding-content">
          <IntermissionMessage slide={intermissionSlide} idPrefix="holding" animated={false} remainingMs={remainingMs} />
        </div>
      </> : <h2 ref={headingRef} id="holding-heading" className="holding-title">{heading}</h2>}
      {showPhotos && <p className="holding-status" role="status" aria-live="polite">{status}</p>}
      <div className="holding-hint">
        <span>T · {textHidden ? 'Show' : 'Hide'} text</span>
        {intermissionSlide && onNext
          ? <button className="holding-resume" type="button" onClick={onNext}>Space / → · Next</button>
          : <button className="holding-resume" type="button" onClick={onResume}>H / Esc · Resume</button>}
        <span>Ctrl+Alt+R · Reset</span>
      </div>
    </section>
  )
}
