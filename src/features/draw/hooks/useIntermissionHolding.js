import { useEffect } from 'react'
import { canStartIntermissionHolding, INTERMISSION_HOLDING_DELAY_MS } from '../model/intermissionHolding.js'
import { scheduleVisibleReveal } from './scheduleVisibleReveal.js'
import { SLIDE_FADE_DURATION_SECONDS } from './slideMotionTiming.js'

export function scheduleIntermissionHolding(onHolding, visibility = document, textFadeMs = 0) {
  return scheduleVisibleReveal(onHolding, INTERMISSION_HOLDING_DELAY_MS + textFadeMs, visibility)
}

export function useIntermissionHolding({ slide, state, dispatch }) {
  useEffect(() => {
    if (!canStartIntermissionHolding(slide, state)) return
    // Give the final caption time to finish fading before its 15-second pause.
    const textFadeMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0 : SLIDE_FADE_DURATION_SECONDS * 1000
    return scheduleIntermissionHolding(() => {
      dispatch({ type: 'AUTO_INTERMISSION_HOLDING', slideId: slide.id, beat: state.beat, expectedState: state })
    }, document, textFadeMs)
  }, [slide, state, dispatch])
}
