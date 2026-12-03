import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { SlideHeading } from '../../../components/SlideText.jsx'
import { contestants } from '../../../data/contestants.js'
import { grandPrize } from '../../../data/prizes.js'
import { formatCurrency } from '../../../lib/formatCurrency.js'

export function FinaleResultsSlide({ prizes, winners, snapshot, entries, isComplete }) {
  const awards = prizes.map((prize) => ({
    id: prize.id,
    name: prize.name,
    value: prize.value,
    number: ['enter', 'forfeit'].includes(snapshot.decisions?.[prize.id]?.choice)
      ? snapshot.replacements[prize.id] : winners[prize.id],
  }))

  if (entries.length) {
    awards.unshift({ ...grandPrize, number: snapshot.grandWinner, grand: true })
  }

  const status = isComplete
    ? entries.length
      ? 'All prizes awarded. Give every winner a round of applause!'
      : 'All prizes awarded. Nobody risked it for the Grand Prize — congratulations to all our winners!'
    : 'The draw is still in progress. Complete the remaining awards to finish.'

  return (
    <div className="slide-content">
      <div className="finale-heading-group">
        <p className="eyebrow">That’s a wrap</p>
        <SlideHeading id="finale-results-heading" lines="A round of applause for all our winners." />
      </div>
      <div id="finale-results-grid" className="finale-results-grid">
        {awards.map((award) => (
          <div key={award.id} className={`result-card${award.grand ? ' is-grand-prize' : ''}`}>
            <WinnerPortrait number={award.number} />
            <div className="result-copy">
              <strong>{contestants[award.number] || 'Awaiting winner'}</strong>
              <span>{award.name} · {formatCurrency(award.value)}</span>
            </div>
          </div>
        ))}
      </div>
      <p id="finale-results-status" className="finale-status" role="status" aria-live="polite">{status}</p>
    </div>
  )
}
