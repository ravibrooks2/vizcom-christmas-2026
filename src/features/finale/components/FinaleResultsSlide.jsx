import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { WinnerPortrait } from '../../../components/WinnerPortrait.jsx'
import { contestants } from '../../../data/contestants.js'
import { grandPrize } from '../../../data/prizes.js'
import { finaleResultsArtwork } from '../../../data/finaleResultsArtwork.js'
import { formatCurrency } from '../../../lib/formatCurrency.js'

const wrapTitle = finaleResultsArtwork.wrapTitle
const [titleLeft, titleTop, titleWidth, titleHeight] = wrapTitle.crop
const wrapTitleUrl = `${import.meta.env.BASE_URL}illustrations/finale/${wrapTitle.file}`

export function FinaleResultsSlide({ prizes, winners, snapshot, entries, isComplete, holding = false }) {
  const rootRef = useRef(null)
  const playbackRef = useRef({ holding, sync: null })
  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      const title = root.querySelector('.finale-winners-title')
      const cards = root.querySelectorAll('.finale-winner-card')
      const entrance = context.conditions.reduce ? null : gsap.timeline({ paused: true })
        .from(title, { autoAlpha: 0, y: 24, duration: 0.65, ease: 'power3.out' }, 0)
        .from(cards, { autoAlpha: 0, y: 38, duration: 0.7, stagger: 0.065, ease: 'power3.out' }, 0.2)
      if (context.conditions.reduce) gsap.set([title, ...cards], { autoAlpha: 1, y: 0 })
      const sync = () => entrance?.paused(Boolean(playback.holding || document.hidden))
      playback.sync = sync
      document.addEventListener('visibilitychange', sync)
      sync()
      return () => {
        document.removeEventListener('visibilitychange', sync)
        entrance?.kill()
        if (playback.sync === sync) playback.sync = null
      }
    }, root)
    return () => motion.revert()
  }, [])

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
  awards.sort((a, b) => b.value - a.value)

  const status = isComplete ? 'All prizes awarded.'
    : 'The draw is still in progress. Complete the remaining awards to finish.'

  return (
    <div ref={rootRef} className="slide-content finale-winners-content">
      <header className="finale-winners-header" data-slide-fixed-header="">
        <h2 id="finale-results-heading" className="finale-winners-title"
          style={{ aspectRatio: `${titleWidth} / ${titleHeight}` }}>
          <img src={wrapTitleUrl} width={wrapTitle.width} height={wrapTitle.height}
            style={{ left: `${-100 * titleLeft / titleWidth}%`, top: `${-100 * titleTop / titleHeight}%`,
              width: `${100 * wrapTitle.width / titleWidth}%` }}
            alt="That’s a wrap" draggable={false} decoding="async" />
        </h2>
      </header>
      <div className="finale-winners-body" data-slide-body="">
        <ul id="finale-results-grid" className={`finale-winners-grid${entries.length ? ' has-grand-prize' : ' has-seven-winners'}`}>
          {awards.map((award) => (
            <li key={award.id} className={`finale-winner-card${award.grand ? ' is-grand-prize' : ''}`}>
              <div className="finale-winner-photo">
                <WinnerPortrait number={award.number} />
              </div>
              <div className="finale-winner-copy">
                <h3>{contestants[award.number] || 'Awaiting winner'}</h3>
                <p>{award.name} <span>· {formatCurrency(award.value)}</span></p>
              </div>
            </li>
          ))}
        </ul>
        <p id="finale-results-status" className={`finale-winners-status${isComplete ? ' visually-hidden' : ''}`}
          role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  )
}
