import { useRef } from 'react'
import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { contestants } from '../../../data/contestants.js'
import { OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'
import { OptInCardDecoration } from './OptInCardDecoration.jsx'
import { useConfirmationSlamMotion } from '../hooks/useConfirmationSlamMotion.js'
import { TakeItOutcomeSlide } from './TakeItOutcomeSlide.jsx'

const confirmationConfettiColours = ['#e2bc62', '#fff3d1', '#a02c42', '#2e8656', '#5687d8']
const confirmationConfettiRadii = ['50%', '1px', '2px', '0px']

function EntryConfirmation({ holding, status, onImpact }) {
  const rootRef = useRef(null)
  useConfirmationSlamMotion(rootRef, holding, { onImpact })

  return <div ref={rootRef} className="game-outcome-confirmation" role="status" aria-label={status}>
    <OpeningIllustration artwork="riskEntryConfirmed" />
    <span className="confirmation-confetti" aria-hidden="true">
      {Array.from({ length: 32 }, (_, index) => <span key={index}
        className={`confirmation-confetti-piece${index % 4 === 0 ? ' confirmation-confetti-piece--dot' : ''}`}
        data-confirmation-confetti-piece=""
        style={{ '--confetti-colour': confirmationConfettiColours[index % confirmationConfettiColours.length],
          '--confetti-radius': confirmationConfettiRadii[index % confirmationConfettiRadii.length] }} />)}
    </span>
  </div>
}

/** Celebration belongs after TAKE IT; RISK IT gets the existing ALL IN artwork. */
export function DecisionOutcomeSlide({
  slide, decision, prize: prizeProp, number: numberProp, holding = false, onContinue, onEntryImpact,
}) {
  const prize = prizeProp || decision?.prize
  const number = numberProp || decision?.number
  if (!prize) return null
  const entered = decision?.choice === 'enter'
  const forfeited = decision?.choice === 'forfeit'
  if (!entered && !forfeited) return <TakeItOutcomeSlide slide={slide} prize={prize} number={number} holding={holding} />
  const name = contestants[number] || 'Contestant'
  const title = entered ? 'RISK IT' : 'TIME’S UP'
  const status = entered ? 'GRAND PRIZE ENTRY CONFIRMED' : 'PRIZE FORFEITED'
  const outcomeSlide = slide || { id: `outcome-${prize.id}` }

  return <OpeningSlideLayout slide={outcomeSlide} title={title} showHeader={!entered}
    className={`game-outcome game-outcome--${entered ? 'enter' : 'forfeit'}`}>
    {entered && <h2 id={`${outcomeSlide.id}-heading`} className="visually-hidden">{status}: {name}</h2>}
    {!entered && <p className="game-outcome-announcement" role="status">{status}</p>}
    <div className="game-outcome-stage">
      <div className="game-outcome-person-column">
        {entered ? <div className="decision-card game-outcome-person is-entered">
          <div className="game-outcome-entry-content">
            <h3 className="game-outcome-entry-name">{name}</h3>
            <strong className="game-outcome-entry-number">#{number}</strong>
          </div>
          <OptInCardDecoration selected holding={holding} />
        </div> : <figure className="game-outcome-person is-forfeited">
          <WinnerPortrait number={number} className="game-outcome-portrait" />
        </figure>}
        {!entered && <h3 className="game-outcome-name">{name}{number && <span> #{number}</span>}</h3>}
      </div>
      {!entered && <div className="game-outcome-copy">
        <h3>Out of time. Back in the draw.</h3>
        <p>{prize.name} will go to a new number.</p>
        <p>No Grand Prize entry. The next person drawn keeps it automatically.</p>
      </div>}
    </div>
    {entered && <EntryConfirmation holding={holding} status={status} onImpact={onEntryImpact} />}
    {!entered && <button type="button" className="game-outcome-continue" disabled={holding || !onContinue} onClick={onContinue}>
      Redraw this prize <span aria-hidden="true">→</span>
    </button>}
  </OpeningSlideLayout>
}
