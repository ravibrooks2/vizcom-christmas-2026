const CLIPS = {
  rolling: 'drum-roll-start.m4a',
  number: 'drum-roll-end.wav',
  logos: 'cha-ching.m4a',
  countdown: 'jeopardy-theme.m4a',
  keep: 'jackpot.m4a',
  enter: 'nfl_theme.m4a',
  impact: 'dramatic-thud.m4a',
  timeout: 'time-rewind.m4a',
  fail: 'fail-horn.m4a',
}

/** Play presentation cues, including paired timeout sounds and gesture retries. */
export function createWinnerNumberAudio({
  baseUrl = '/',
  audioFactory = (source) => typeof Audio === 'undefined' ? null : new Audio(source),
  gestureTarget = typeof document === 'undefined' ? null : document,
} = {}) {
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const clips = Object.fromEntries(Object.entries(CLIPS).map(([name, filename]) => {
    let audio = null
    try {
      audio = audioFactory(`${prefix}audio/${filename}`)
      if (audio) {
        audio.preload = 'auto'
        audio.loop = name === 'rolling' || name === 'countdown'
        audio.load?.()
      }
    } catch { /* Missing audio must never interrupt the presentation. */ }
    return [name, audio]
  }))
  let phase = 'idle'
  let identity
  const sessions = new Set()
  let disposed = false
  let listening = false
  let paused = false
  const gestureOptions = { capture: true }

  function pauseClip(audio, reset = false) {
    if (!audio) return
    try { audio.pause() } catch { /* Playback may already be unavailable. */ }
    if (reset) {
      try { audio.currentTime = 0 } catch { /* Seeking can fail before metadata loads. */ }
      audio.onended = null
    }
  }

  function stopListening() {
    if (!listening) return
    gestureTarget.removeEventListener('pointerdown', retry, gestureOptions)
    gestureTarget.removeEventListener('keydown', retry, gestureOptions)
    listening = false
  }

  function listen() {
    if (listening || !gestureTarget || disposed || paused) return
    gestureTarget.addEventListener('pointerdown', retry, gestureOptions)
    gestureTarget.addEventListener('keydown', retry, gestureOptions)
    listening = true
  }

  function updateListening() {
    const needsGesture = [...sessions].some(session =>
      !session.ended && (session.status === 'pending' || session.status === 'blocked'))
    if (!disposed && !paused && needsGesture) listen()
    else stopListening()
  }

  function failed(session, attempt, error) {
    if (disposed || paused || !sessions.has(session) || session.ended || session.attempt !== attempt) return
    session.status = error?.name === 'NotAllowedError' ? 'blocked' : 'failed'
    updateListening()
  }

  function play(session) {
    if (disposed || paused || !sessions.has(session) || session.ended) return
    const attempt = ++session.attempt
    session.status = 'pending'
    // Register before play(): the first interaction may precede its rejection.
    updateListening()
    try {
      const pending = session.audio.play()
      Promise.resolve(pending).then(() => {
        if (disposed || paused || !sessions.has(session)) {
          // A delayed play resolution cannot revive a cue from the previous phase.
          const reused = [...sessions].some(active => active.audio === session.audio && !active.ended)
          if (paused && reused) pauseClip(session.audio)
          else if (!reused) pauseClip(session.audio, true)
        } else if (session.ended) pauseClip(session.audio)
        else if (session.attempt === attempt) {
          session.status = 'playing'
          updateListening()
        }
      }, (error) => failed(session, attempt, error))
    } catch (error) { failed(session, attempt, error) }
  }

  function retry() {
    for (const session of sessions) {
      if (session.status === 'pending' || session.status === 'blocked') play(session)
    }
  }

  function cue(nextPhase, nextIdentity, names = [nextPhase]) {
    if (disposed || (phase === nextPhase && Object.is(identity, nextIdentity))) return
    phase = nextPhase
    identity = nextIdentity
    sessions.clear()
    stopListening()
    Object.values(clips).forEach(audio => pauseClip(audio, true))
    for (const name of names) {
      const audio = clips[name]
      if (!audio) continue
      const session = { audio, attempt: 0, ended: false, status: 'ready' }
      sessions.add(session)
      audio.onended = () => {
        if (!sessions.has(session)) return
        session.ended = true
        session.status = 'ended'
        updateListening()
      }
    }
    sessions.forEach(play)
  }

  function stop() {
    phase = 'idle'
    identity = undefined
    sessions.clear()
    stopListening()
    Object.values(clips).forEach(audio => pauseClip(audio, true))
  }

  return {
    startRolling: () => cue('rolling'),
    finishNumber: () => cue('number'),
    revealLogos: () => cue('logos'),
    startCountdown: (round) => cue('countdown', round),
    takePrize: (round) => cue('keep', round),
    riskPrize: (round) => cue('enter', round),
    slamEntry(round) {
      if (phase === 'enter' && Object.is(identity, round)) cue('impact', round)
    },
    timeoutPrize: (round) => cue('forfeit', round, ['fail', 'timeout']),
    rewindPrize(round) {
      // The redraw transition may request its rewind again while the horn rings.
      if (phase === 'forfeit' && Object.is(identity, round)) return
      cue('timeout', round)
    },
    pause() {
      if (disposed || paused) return
      paused = true
      stopListening()
      Object.values(clips).forEach(audio => pauseClip(audio))
    },
    resume() {
      if (disposed || !paused) return
      paused = false
      for (const session of sessions) {
        if (!session.ended && session.status !== 'failed') play(session)
      }
    },
    stop,
    dispose() {
      if (disposed) return
      disposed = true
      stop()
      Object.values(clips).forEach((audio) => {
        try {
          audio?.removeAttribute?.('src')
          audio?.load?.()
        } catch { /* Releasing an unavailable media element is optional. */ }
      })
    },
  }
}
