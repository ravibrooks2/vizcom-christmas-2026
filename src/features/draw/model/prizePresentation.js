import { prizes } from '../../../data/prizes.js'
import { confirmedDecisionFor } from '../../finale/model/winnerDecision.js'

/** A forfeited prize reuses its original artwork and copy, keeping redraw identity. */
export function prizePresentationFor(slide, state) {
  if (!slide?.redrawOf || !state?.finale || !state.winners ||
    confirmedDecisionFor(state, slide.redrawOf)?.choice !== 'forfeit') return slide
  const original = prizes.find(({ id }) => id === slide.redrawOf)
  return original ? {
    ...slide,
    ...original,
    id: slide.id,
    redrawOf: slide.redrawOf,
    useOriginalPresentation: true,
  } : slide
}
