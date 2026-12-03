import { useEffect } from 'react'
import { AUTO_REVEAL_DELAY_MS, autoRevealSource } from '../model/autoReveal.js'
import { scheduleVisibleReveal } from './scheduleVisibleReveal.js'

export function scheduleAutoTextReveal(onReveal, visibility = document) {
  return scheduleVisibleReveal(onReveal, AUTO_REVEAL_DELAY_MS, visibility)
}

export function useAutoTextReveal({ slide, state, dispatch }) {
  useEffect(() => {
    if (state.holdingMode || state.dialog || autoRevealSource(slide, state.beat) !== 'timer') return

    // Every step, including Back, gets a fresh delay before continuing text.
    return scheduleAutoTextReveal(() => {
      dispatch({ type: 'AUTO_REVEAL', slideId: slide.id, beat: state.beat, expectedState: state })
    })
    // A new draw state also restarts Home/Reset when they return to the same beat.
  }, [slide, state, dispatch])
}
