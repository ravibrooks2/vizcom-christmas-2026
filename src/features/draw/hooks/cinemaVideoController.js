/** Coordinate the native player with the deck without losing a user's pause. */
export function createCinemaVideoController(video, {
  source, width = 360, height = 640, isHolding = () => false, onState, eventDocument = document,
}) {
  let disposed = false
  let intendedPlaying = true
  let internalPause = false
  let playVersion = 0
  // Development Strict Mode reuses the element after the first cleanup.
  if (video.getAttribute('src') !== source) video.src = source
  const blocked = () => isHolding() || eventDocument.hidden
  const update = (patch) => { if (!disposed) onState(patch) }
  async function play() {
    if (disposed || blocked() || video.ended) return
    const version = ++playVersion
    try {
      await video.play()
      if (!disposed && version === playVersion) update({ blocked: false })
    } catch (error) {
      if (!disposed && version === playVersion && !blocked() && error.name !== 'AbortError') {
        update({ blocked: true, playing: false })
      }
    }
  }
  function pauseInternally() {
    playVersion += 1
    if (!video.paused) {
      internalPause = true
      video.pause()
    }
  }
  function sync() {
    if (disposed) return
    if (blocked()) pauseInternally()
    else if (intendedPlaying && !video.ended) void play()
  }
  function toggle() {
    if (disposed || blocked()) return
    intendedPlaying = video.paused || video.ended
    if (intendedPlaying) {
      if (video.ended) video.currentTime = 0
      void play()
    } else {
      playVersion += 1
      video.pause()
    }
  }
  function restart() {
    video.currentTime = 0
    intendedPlaying = true
    update({ ended: false, blocked: false })
    void play()
  }
  function retry() {
    intendedPlaying = true
    update({ error: '', blocked: false, ready: false, ended: false })
    video.load()
    sync()
  }
  function onMetadata() {
    update({ width: video.videoWidth || width, height: video.videoHeight || height })
  }
  function onPlaying() {
    if (blocked()) return pauseInternally()
    if (video.paused) return
    intendedPlaying = true
    update({ playing: true, blocked: false, ended: false, ready: true, error: '' })
  }
  function onPause() {
    if (internalPause) internalPause = false
    else if (!blocked() && video.paused) {
      intendedPlaying = false
      playVersion += 1
    }
    update({ playing: !video.paused })
  }
  function onEnded() {
    intendedPlaying = false
    update({ playing: false, ended: true, blocked: false })
  }
  function onError() {
    intendedPlaying = false
    update({ playing: false, ready: false, blocked: false,
      error: 'The film could not be loaded. Try again or continue to the next slide.' })
  }
  const onReady = () => update({ ready: true })
  const onVolume = () => update({ muted: video.muted || video.volume === 0 })
  function onKeyDown(event) {
    if (disposed || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || blocked()) return
    if (![' ', 'p'].includes(event.key.toLowerCase())) return
    const target = event.target
    if (target?.isContentEditable || target?.closest?.(
      'button, a, input, select, textarea, summary, dialog, [role="button"], [role="link"]',
    )) return
    event.preventDefault()
    if (!event.repeat) toggle()
  }
  const listeners = { loadedmetadata: onMetadata, canplay: onReady, playing: onPlaying,
    pause: onPause, ended: onEnded, error: onError, volumechange: onVolume }
  const keyboardOptions = { capture: true }
  Object.entries(listeners).forEach(([name, handler]) => video.addEventListener(name, handler))
  eventDocument.addEventListener('visibilitychange', sync)
  eventDocument.addEventListener('keydown', onKeyDown, keyboardOptions)
  if (video.readyState >= 1) onMetadata()
  sync()
  return { sync, toggle, restart, retry,
    toggleMuted() {
      const muted = video.muted || video.volume === 0
      video.muted = !muted
      if (muted && video.volume === 0) video.volume = 1
    },
    destroy() {
      disposed = true
      playVersion += 1
      eventDocument.removeEventListener('visibilitychange', sync)
      eventDocument.removeEventListener('keydown', onKeyDown, keyboardOptions)
      Object.entries(listeners).forEach(([name, handler]) => video.removeEventListener(name, handler))
      video.pause()
      video.removeAttribute('src')
      video.load()
    },
  }
}
