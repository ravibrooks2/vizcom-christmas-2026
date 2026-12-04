import { contestants } from '../../../data/contestants.js'
import { DECISION_DURATION_MS } from '../model/winnerDecision.js'
import { OpeningIllustration } from './OpeningIllustration.jsx'

/** Both decision slides use the same live clock and emerald-and-gold surround. */
export function DecisionClock({ number, remainingMs = DECISION_DURATION_MS, compact = false }) {
  const seconds = Math.ceil(Math.max(0, remainingMs) / 1000)
  const time = `00:${String(seconds).padStart(2, '0')}`

  return <div className={`game-decision-clock${compact ? ' candidate-decision-countdown' : ''}${seconds <= 10 ? ' is-urgent' : ''}`}>
    <OpeningIllustration artwork="decisionVaultClock" className="game-decision-frame game-decision-frame--clock" />
    <span className="game-decision-clock-label">TIME TO DECIDE</span>
    {!compact && <h3 className="game-decision-contestant">{contestants[number] || 'Your contestant'}{number && <span> #{number}</span>}</h3>}
    <output role="timer" aria-live="off" aria-label={`${seconds} seconds remaining`}>{time}</output>
    <span className="game-decision-clock-track" aria-hidden="true">
      <span style={{ transform: `scaleX(${seconds / (DECISION_DURATION_MS / 1000)})` }} />
    </span>
    {!compact && <span className="game-decision-clock-note">Your first answer is your final answer.</span>}
  </div>
}
