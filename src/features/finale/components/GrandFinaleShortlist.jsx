import { Reveal } from '../../../components/Reveal.jsx'
import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { contestants } from '../../../data/contestants.js'

export function GrandFinaleShortlist({ entries, beat }) {
  return (
    <Reveal beat={beat} at={2} className="finale-shortlist">
      <h3>In the grand draw</h3>
      <div id="finale-entrants" className="finale-entrants">
        {entries.map((entry) => (
          <div key={entry.number} className="entrant-card">
            <WinnerPortrait number={entry.number} />
            <div>
              <strong>{contestants[entry.number]}</strong>
              <span>Draw number {entry.number}</span>
            </div>
          </div>
        ))}
      </div>
      <p id="finale-grand-status" className="finale-status" role="status" aria-live="polite">
        {entries.length} confirmed entrant{entries.length === 1 ? '' : 's'} · Draw only from the numbers shown
      </p>
    </Reveal>
  )
}
