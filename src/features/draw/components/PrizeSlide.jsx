import { useRef } from 'react'
import { PrizeImage } from '../../../components/PrizeImage.jsx'
import { Reveal } from '../../../components/Reveal.jsx'
import { SlideHeading, SlideIntro } from '../../../components/SlideText.jsx'
import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { ImageExpandButton } from '../../../components/ImageExpandButton.jsx'
import { contestants } from '../../../data/contestants.js'
import { prizes } from '../../../data/prizes.js'
import { WinnerNumberEntry } from './WinnerNumberEntry.jsx'
import { RedrawArtwork } from './RedrawArtwork.jsx'
import { OpeningIllustration } from '../../finale/components/OpeningIllustration.jsx'
import { DecisionClock } from '../../finale/components/DecisionClock.jsx'
import { useSingleLineHeading } from '../../../hooks/useSingleLineHeading.js'
import { GrandPrizeHeading } from '../../finale/components/GrandPrizeHeading.jsx'
import { GrandPrizeAtmosphere } from '../../finale/components/GrandPrizeAtmosphere.jsx'

function CandidateNameRibbon({ name, number }) {
  const nameRef = useRef(null)
  useSingleLineHeading(nameRef, `${name} · #${number}`)

  return <div className="candidate-name-ribbon">
    <div className="candidate-ribbon-content">
      <OpeningIllustration artwork="emeraldRibbon" />
      <strong ref={nameRef} className="candidate-ribbon-name">{name} <span className="candidate-ribbon-number">· #{number}</span></strong>
    </div>
  </div>
}

export function PrizeSlide({ slide, beat, winner, entry, winnerStatus, decision, redrawPosition, redrawCount, prizeTextDelay = 0, prizePhotoDelay = 0, winnerPhotoDelay = 0, onExpandPrize, onExpandWinner, children }) {
  const isRedraw = Boolean(slide.redrawOf)
  const grandPrizeOffer = slide.presentation === 'grand-prize-offer'
  const showRedrawNumber = isRedraw && !slide.useOriginalPresentation
  // Completed awards use the shared celebration; this frame is only for a
  // neutral original contestant before their decision or for number entry.
  const candidate = !isRedraw && !slide.isGrand && winnerStatus === 'pending'
  const prizeBeat = entry ? Math.max(beat, 2) : beat
  const winnerBeat = candidate && winner && !entry ? beat : 0

  return (
    <>
    {grandPrizeOffer && <GrandPrizeAtmosphere />}
    {isRedraw && <RedrawArtwork />}
    <div className={`slide-content${candidate ? ' has-candidate' : ''}${isRedraw ? ' redraw-slide-content' : ''}`}>
      {grandPrizeOffer ? <div className="slide-heading grand-prize-draw-heading">
        <GrandPrizeHeading id={`${slide.id}-heading`} />
      </div> : <>
        <SlideIntro id={`${slide.id}-intro`} data-reveal-delay={prizeTextDelay || undefined}>{slide.intro}</SlideIntro>
        <SlideHeading id={`${slide.id}-heading`} lines={slide.heading} beat={prizeBeat} delay={prizeTextDelay} />
      </>}
      <div className={`prize-card-placement${isRedraw ? ' redraw-prize-placement' : ''}`}>
        <Reveal className={`prize-card prize-card-image${slide.isGrand ? ' grand-prize-frame' : ''}`} beat={prizeBeat} at={2} delay={prizePhotoDelay}>
          <PrizeImage prize={slide} onExpand={onExpandPrize} />
          {!slide.isGrand && (
            <span
              className="prize-number"
              aria-label={showRedrawNumber
                ? `Returned prize ${redrawPosition} of ${redrawCount}`
                : `Prize ${slide.number} of ${slide.total || prizes.length}`}
            >
              {showRedrawNumber
                ? `REDRAW ${redrawPosition} / ${redrawCount}`
                : `${String(slide.number).padStart(2, '0')} / ${slide.total || prizes.length}`}
            </span>
          )}
        </Reveal>
      </div>
      <Reveal className={`winner${candidate ? ' candidate' : ''}`} beat={entry ? 3 : winnerBeat} at={3} role="group"
        aria-label={entry ? 'Drawn number entry' : candidate && winner ? `Selected contestant: ${contestants[winner]}` : undefined}>
        <div className="winner-card-placement">
          <figure className="winner-photo-frame">
            <Reveal className="winner-photo-reveal" beat={winnerBeat} at={3} delay={winnerPhotoDelay}>
              {candidate && winner && !entry && <>
                <div className="winner-photo-surface candidate-photo-surface">
                  <WinnerPortrait number={winner} className="winner-photo" />
                  <ImageExpandButton label="Enlarge contestant image" onExpand={onExpandWinner} />
                </div>
                <figcaption className="candidate-caption">
                  <CandidateNameRibbon name={contestants[winner]} number={winner} />
                </figcaption>
              </>}
            </Reveal>
            {candidate && winner && !entry && beat === 3 && decision && !decision.confirmed &&
              <DecisionClock number={winner} remainingMs={decision.remainingMs} compact />}
            {entry && <WinnerNumberEntry {...entry} />}
          </figure>
        </div>
      </Reveal>
      {children}
    </div>
    </>
  )
}
