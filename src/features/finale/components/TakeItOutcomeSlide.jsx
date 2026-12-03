import { useRef } from 'react'
import { PrizeImage } from '../../../components/PrizeImage.jsx'
import { WinnerPhotoFrame } from '../../../components/WinnerPhotoFrame.jsx'
import { contestants } from '../../../data/contestants.js'
import { grandWinnerFrameArtwork, grandWinnerGreetingUrl } from '../../../data/grandWinnerArtwork.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'
import { useTakeItCelebrationMotion } from '../hooks/useTakeItCelebrationMotion.js'

/** Sparse perimeter pieces leave the winner's face and name unobstructed. */
function GrandPrizeConfetti() {
  return <div className="grand-prize-confetti" aria-hidden="true">
    {Array.from({ length: 28 }, (_, index) => {
      const side = index % 2
      const column = Math.floor(index / 2) % 4
      return <span key={index} className="grand-prize-confetti-piece" style={{
        left: `${side ? 86 + column * 3.8 : 2.5 + column * 3.8}%`,
        top: `${(index * 31 + 3) % 89}%`,
        '--confetti-turn': `${index * 37}deg`,
      }} />
    })}
  </div>
}

/** Keep the portrait prominent, with balloon lettering and corner keepsakes. */
export function TakeItOutcomeSlide({ slide, prize, number, title = 'TAKE IT', holding = false }) {
  const rootRef = useRef(null)
  const name = contestants[number] || 'Contestant'
  const outcomeSlide = slide || { id: `outcome-${prize.id}` }
  const showRibbon = title !== 'TAKE IT'
  const isGrand = Boolean(prize.isGrand)
  useTakeItCelebrationMotion(rootRef, { holding, identity: `${outcomeSlide.id}:${prize.id}:${number}:${title}` })

  return <OpeningSlideLayout slide={outcomeSlide} title={title} showHeader={showRibbon}
    className={`game-outcome game-outcome--keep take-it-celebration${showRibbon ? '' : ' take-it-celebration--fullscreen'}${isGrand ? ' grand-prize-celebration' : ''}`}>
    <div ref={rootRef} className="take-it-winner">
      {isGrand && <GrandPrizeConfetti />}
      <div className="take-it-photo-group">
        {!showRibbon && <h2 id={`${outcomeSlide.id}-heading`} className="visually-hidden">{isGrand ? 'Grand Prize winner' : 'Winner'}: {name}</h2>}
        {isGrand && <p className="grand-prize-winner-label" aria-hidden="true">Grand Prize</p>}
        <figure className="winner-photo-frame take-it-portrait" aria-label={`Winner: ${name}`}>
          <WinnerPhotoFrame number={number} artwork={isGrand ? grandWinnerFrameArtwork : undefined} />
          {isGrand && <span className="grand-prize-frame-glints" aria-hidden="true"><i /><i /><i /></span>}
        </figure>
        <div className="take-it-award-cards">
          <div className="take-it-mini-card take-it-mini-card--prize"><PrizeImage prize={prize} /></div>
          <div className="take-it-mini-card take-it-mini-card--greeting">
            <img src={isGrand ? grandWinnerGreetingUrl : `${import.meta.env.BASE_URL}illustrations/opening-rules/festive-christmas-card.png`}
              width={1672} height={941} alt={isGrand ? 'Congratulations!' : 'Merry Christmas'} draggable={false} decoding="async" />
          </div>
        </div>
        {showRibbon && <h3 className="take-it-name">{name}{number && <span> #{number}</span>}</h3>}
      </div>
    </div>
  </OpeningSlideLayout>
}
