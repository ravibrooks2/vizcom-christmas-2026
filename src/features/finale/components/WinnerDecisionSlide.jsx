import { gameShowCopy } from '../../../data/gameShowCopy.js'
import { formatCurrency } from '../../../lib/formatCurrency.js'
import { OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'
import { SummerIllustration } from './SummerIllustration.jsx'
import { DecisionOutcomeSlide } from './DecisionOutcomeSlide.jsx'
import { DecisionClock } from './DecisionClock.jsx'
import { DecisionPortrait } from './DecisionPortrait.jsx'

/** Each button records the final answer; the clock continues from the winner portrait. */
export function WinnerDecisionSlide({
  slide, prize: prizeProp, number: numberProp, decision, holding = false, onCommit, onContinue, onEntryImpact,
}) {
  const prize = prizeProp || decision?.prize
  const number = numberProp || decision?.number
  if (!prize) return null
  if (decision?.confirmed) return <DecisionOutcomeSlide slide={slide} prize={prize} number={number}
    decision={decision} holding={holding} onContinue={onContinue} onEntryImpact={onEntryImpact} />

  const seconds = Math.ceil(Math.max(0, decision?.remainingMs ?? 30000) / 1000)
  const disabled = holding || decision?.expired || seconds === 0 || !number

  return <OpeningSlideLayout slide={slide || { id: `decision-${prize.id}` }}
    title="RISK IT OR TAKE IT" className="game-decision">
    <div className="game-decision-overview">
      <DecisionPortrait number={number} />
      <DecisionClock number={number} remainingMs={decision?.remainingMs} />
    </div>
    <div className="game-decision-options" aria-label="Make your final choice">
      <button type="button" className="game-decision-option game-decision-option--keep"
        disabled={disabled} aria-keyshortcuts="K 1" onClick={() => onCommit?.('keep')}>
        <OpeningIllustration artwork="decisionVaultKeep" className="game-decision-frame game-decision-frame--option" />
        <SummerIllustration artwork="takeItHandshake" className="game-decision-option-art" />
        <span className="game-decision-option-copy"><strong>TAKE IT</strong>
          <span>Keep your guaranteed prize.</span><small>{prize.name} · {formatCurrency(prize.value)}</small></span>
        <kbd>K / 1</kbd>
      </button>
      <button type="button" className="game-decision-option game-decision-option--enter"
        disabled={disabled} aria-keyshortcuts="R 2" onClick={() => onCommit?.('enter')}>
        <OpeningIllustration artwork="decisionVaultRisk" className="game-decision-frame game-decision-frame--option" />
        <SummerIllustration artwork="entryTicket" className="game-decision-option-art" />
        <span className="game-decision-option-copy"><strong>RISK IT</strong>
          <span>Give it up. Go for the Grand Prize.</span><small>{gameShowCopy.grandPrize}</small></span>
        <kbd>R / 2</kbd>
      </button>
    </div>
    <p className="game-decision-rule">30 seconds. No take-backs. No answer? The prize is redrawn.</p>
  </OpeningSlideLayout>
}
