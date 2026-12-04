import { useLayoutEffect, useMemo, useRef } from 'react'
import { createWinnerNumberAudio } from '../audio/winnerNumberAudio.js'
import { createDecisionAudioPlayback } from '../../finale/model/decisionAudio.js'

/** One sound owner follows the draw, countdown and outcome animations. */
export function usePresentationAudio({ state, slide, decision }) {
  const controllerRef = useRef(null)
  const playbackRef = useRef(null)
  const latestRef = useRef({ state, slide, decision })
  const audio = useMemo(() => {
    function controller() {
      return controllerRef.current ??= createWinnerNumberAudio({ baseUrl: import.meta.env.BASE_URL })
    }
    return {
      startRolling: () => controller().startRolling(),
      finishNumber: () => controller().finishNumber(),
      revealLogos: () => controller().revealLogos(),
      startCountdown: (identity) => controller().startCountdown(identity),
      takePrize: (identity) => controller().takePrize(identity),
      riskPrize: (identity) => controller().riskPrize(identity),
      slamEntry: (identity) => controller().slamEntry(identity),
      rewindPrize: (identity) => controller().rewindPrize(identity),
      timeoutPrize: (identity) => controller().timeoutPrize(identity),
      pause: () => controller().pause(),
      resume: () => controller().resume(),
      stop: () => controller().stop(),
    }
  }, [])

  const sync = useMemo(() => () => {
    const snapshot = latestRef.current
    const paused = Boolean(snapshot.state.holdingMode || document.hidden)
    if (paused) audio.pause()
    const cue = playbackRef.current?.sync({ ...snapshot, active: !document.hidden })
    const freshWinner = snapshot.state.freshWinnerReveal?.slideId === snapshot.slide.id
    if (!cue && !snapshot.state.dialog && !freshWinner) audio.stop()
    if (!paused) audio.resume()
  }, [audio])

  useLayoutEffect(() => {
    const controller = controllerRef.current ??= createWinnerNumberAudio({ baseUrl: import.meta.env.BASE_URL })
    playbackRef.current = createDecisionAudioPlayback(audio)
    const pause = () => controller.pause()
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener('visibilitychange', sync)
      controller.dispose()
      controllerRef.current = null
      playbackRef.current = null
    }
  }, [audio, sync])

  useLayoutEffect(() => {
    latestRef.current = { state, slide, decision }
    sync()
  }, [state, slide, decision, sync])

  return audio
}
