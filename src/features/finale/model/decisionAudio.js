import { decisionViewFor } from './winnerDecision.js'

const outcomeCues = { keep: 'takePrize', enter: 'riskPrize', forfeit: 'timeoutPrize' }

function decisionIdentity(decision) {
  return `${decision.prizeId}:${decision.number}`
}

function committedDecision(state, candidate) {
  if (!candidate) return null
  const saved = state.finale.decisions?.[candidate.prizeId]
  return saved?.number === candidate.number && state.winners[candidate.prizeId] === candidate.number &&
    Object.hasOwn(outcomeCues, saved.choice) ? saved : null
}

function outcomeRoute(slide, prizeId, choice) {
  return choice === 'forfeit' ? slide.redrawOf === prizeId
    : slide.type === 'outcome' && slide.prizeId === prizeId
}

/** Follow live decisions without replaying saved choices when browsing history. */
export function createDecisionAudioPlayback(audio) {
  let previousCandidate = null
  let previousReveal = null
  let cue = null
  let paused = false

  const stop = () => {
    if (cue) audio.stop()
    cue = null
    paused = false
  }

  return {
    sync({ state, slide, decision = decisionViewFor(state, slide), active = true }) {
      const candidate = decision && !decision.confirmed && ['prize', 'decision'].includes(slide.type)
        ? { prizeId: decision.prizeId, number: decision.number } : null
      const committed = committedDecision(state, previousCandidate)
      const fresh = committed && outcomeRoute(slide, previousCandidate.prizeId, committed.choice)
        ? { ...previousCandidate, choice: committed.choice } : null
      previousCandidate = candidate
      const reveal = state.freshWinnerReveal
      const revealIdentity = reveal ? `${reveal.slideId}:${reveal.number}` : null
      const replacement = slide.redrawOf && state.finale.replacements?.[slide.redrawOf]
      const freshRedraw = slide.type === 'prize' && slide.redrawOf && state.beat >= 3 && replacement &&
        reveal?.slideId === slide.id && reveal.number === replacement && revealIdentity !== previousReveal
      previousReveal = revealIdentity

      // Number entry's child effects may already have started a new draw sound.
      // Relinquish ownership rather than silencing that newer cue here.
      if (state.dialog || state.winnerEntryPending || state.winnerDockPending || state.winnerReveal) {
        cue = null
        paused = false
        return null
      }

      const audible = active && !state.holdingMode
      const round = candidate && state.decisionRounds?.[candidate.prizeId]
      const countdown = candidate && !state.finale.locked && decision.optionsVisible &&
        !decision.expired && decision.remainingMs > 0 && decision.running && round?.running && round.token
        ? candidate : null

      if (fresh && audible) {
        cue = {
          phase: fresh.choice === 'forfeit' ? 'rewind' : fresh.choice,
          identity: decisionIdentity(fresh), prizeId: fresh.prizeId, number: fresh.number,
          choice: fresh.choice, slideId: slide.id,
        }
        paused = false
        audio[outcomeCues[fresh.choice]](cue.identity)
        return cue
      }

      if (audible && cue?.phase === 'enter' && slide.type === 'prize' &&
        slide.redrawOf === cue.prizeId && !replacement && committedDecision(state, cue)?.choice === 'enter') {
        cue = { ...cue, phase: 'rewind', slideId: slide.id }
        paused = false
        audio.rewindPrize(cue.identity)
        return cue
      }

      if (freshRedraw && audible) {
        cue = {
          phase: 'redraw', identity: `redraw-${slide.redrawOf}:${replacement}`,
          prizeId: slide.redrawOf, number: replacement, slideId: slide.id,
        }
        paused = false
        audio.takePrize(cue.identity)
        return cue
      }

      const countdownIdentity = countdown && decisionIdentity(countdown)
      const sameCountdown = cue?.phase === 'countdown' && cue.identity === countdownIdentity
      const sameOutcome = cue && cue.phase !== 'countdown' && cue.slideId === slide.id &&
        committedDecision(state, cue)?.choice === cue.choice && outcomeRoute(slide, cue.prizeId, cue.choice)
      const sameRedraw = cue?.phase === 'redraw' && cue.slideId === slide.id && slide.type === 'prize' &&
        slide.redrawOf === cue.prizeId && state.beat >= 3 && replacement === cue.number
      const sameRewind = cue?.phase === 'rewind' && cue.slideId === slide.id && slide.type === 'prize' &&
        slide.redrawOf === cue.prizeId && !replacement && committedDecision(state, cue)?.choice === cue.choice

      if (cue && !sameCountdown && !sameOutcome && !sameRedraw && !sameRewind) stop()

      if (!audible) {
        if (cue && !paused) {
          audio.pause()
          paused = true
        }
        return cue
      }

      if (countdown && !sameCountdown) {
        cue = { phase: 'countdown', identity: countdownIdentity, ...countdown, slideId: slide.id }
        paused = false
        audio.startCountdown(cue.identity)
      } else if (cue && paused) {
        audio.resume()
        paused = false
      }
      return cue
    },
  }
}
