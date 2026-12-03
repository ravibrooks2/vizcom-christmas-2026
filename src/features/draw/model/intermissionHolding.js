export const INTERMISSION_HOLDING_DELAY_MS = 15000

export function canStartIntermissionHolding(slide, state) {
  return slide.id === 'intermission' && state.beat === slide.lastBeat &&
    !state.intermissionHoldingStarted && !state.holdingMode && !state.dialog &&
    !state.winnerEntryPending && !state.winnerDockPending && !state.winnerReveal
}
