import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { contestants } from '../../../data/contestants.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'

function ContenderCard({ number }) {
  return <li className="contender-slot">
    <article className="contender-card" aria-label={`${contestants[number]}, draw number ${number}`}>
      <figure className="contender-portrait">
        <WinnerPortrait number={number} className="contender-photo" />
      </figure>
      <div className="contender-details">
        <h3 className="contender-name">{contestants[number]}</h3>
        <p className="contender-number">#{number}</p>
        <span className="contender-entry-badge">Grand Prize entry confirmed</span>
      </div>
    </article>
  </li>
}

/** Display the same confirmed RISK IT shortlist used by the Grand Prize draw. */
export function FinaleChoicesSlide({
  prizes, winners, snapshot, entries = [], returnedPrizes = [], message,
}) {
  const missing = prizes.filter((prize) => !winners[prize.id])
  const pending = prizes.filter((prize) => {
    const decision = snapshot.decisions?.[prize.id]
    return decision?.number !== winners[prize.id] || !['keep', 'enter', 'forfeit'].includes(decision?.choice)
  })
  const pendingRedraws = returnedPrizes.filter((prize) => !snapshot.replacements?.[prize.id])
  const incomplete = missing.length > 0 || pending.length > 0 || pendingRedraws.length > 0
  const status = missing.length
    ? `Complete ${missing.length} remaining Fast 7 draw${missing.length === 1 ? '' : 's'} before continuing.`
    : pending.length
      ? `Complete ${pending.length} remaining decision${pending.length === 1 ? '' : 's'} before continuing.`
      : pendingRedraws.length
        ? `Complete ${pendingRedraws.length} remaining redraw${pendingRedraws.length === 1 ? '' : 's'} before continuing.`
        : snapshot.locked
          ? 'Grand Prize contenders confirmed. Every decision is final.'
          : message || 'All decisions are final. Continue to the Grand Prize finale.'

  return <OpeningSlideLayout slide={{ id: 'finale-choices' }} className="contenders-content"
    title="THE GRAND PRIZE CONTENDERS" ribbonEntrance
    subtitle={entries.length ? 'They risked it. Now they’re in.' : 'One bold choice. A place in the finale.'}>
    <section className="contenders-board" aria-label="Confirmed Grand Prize contenders">
      {entries.length ? <ul className="contenders-grid" data-contender-count={entries.length}
        style={{ '--contender-count': entries.length }}>
        {entries.map(({ number }) => <ContenderCard key={number} number={number} />)}
      </ul> : <div className="contenders-empty">
        <h3>{incomplete ? 'The contenders are still being decided.' : 'No Grand Prize contenders.'}</h3>
        <p>{incomplete ? 'Confirmed RISK IT entrants will appear here.' : 'No one opted in for the Grand Prize.'}</p>
      </div>}
    </section>
    <p id="finale-choice-status" className={incomplete ? 'contenders-status' : 'visually-hidden'}
      role="status" aria-live="polite">{status}</p>
  </OpeningSlideLayout>
}
