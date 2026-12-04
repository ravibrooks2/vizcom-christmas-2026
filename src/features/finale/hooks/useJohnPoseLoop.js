import { useLayoutEffect, useRef } from 'react'
import { createJohnPoseClock, johnPoseFrame } from '../model/johnPoseLoop.js'

/** Only John's transparent pose layers change; the surrounding scene stays fixed. */
export function useJohnPoseLoop(rootRef, { holding = false, identity, poseDurationMs, fadeDurationMs }) {
  const playbackRef = useRef({ holding, sync: null })

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const poses = Array.from(root.querySelectorAll('[data-john-pose]'))
    if (!poses.length) return
    const images = poses.flatMap((pose) => Array.from(pose.querySelectorAll('img')))
    const content = root.closest('.slide-content')
    const stage = root.closest('.stage')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const playback = playbackRef.current
    let disposed = false

    function render(elapsedMs) {
      if (disposed) return
      const frame = johnPoseFrame(elapsedMs, poses.length, { poseDurationMs, fadeDurationMs })
      poses.forEach((pose, index) => {
        pose.style.opacity = String(frame.opacities[index])
        pose.style.visibility = frame.opacities[index] > 0 ? 'visible' : 'hidden'
      })
      root.dataset.johnPose = String(frame.current)
    }

    const clock = createJohnPoseClock({
      now: () => performance.now(),
      requestFrame: (callback) => window.requestAnimationFrame(callback),
      cancelFrame: (frame) => window.cancelAnimationFrame(frame),
      onFrame: render,
    })
    render(0)

    function sync() {
      if (disposed) return
      const ready = !content?.hasAttribute('data-ribbon-entrance') || content.dataset.ribbonReady === 'true'
      const imagesReady = images.every((image) => image.complete && image.naturalWidth > 0)
      const enabled = ready && imagesReady && !playback.holding && !document.hidden && !stage?.hidden
      clock.setRunning(enabled && !motion.matches)
      if (motion.matches) {
        clock.reset()
        root.dataset.johnLoop = 'reduced'
      } else root.dataset.johnLoop = !ready || !imagesReady ? 'waiting' : enabled ? 'running' : 'paused'
    }
    playback.sync = sync
    const observer = new MutationObserver(sync)
    if (content) observer.observe(content, { attributes: true, attributeFilter: ['data-ribbon-ready'] })
    for (const image of images) {
      image.addEventListener('load', sync)
      image.addEventListener('error', sync)
    }
    void Promise.allSettled(images.map((image) => Promise.resolve().then(() => image.decode?.())))
      .then(sync)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    sync()

    return () => {
      disposed = true
      clock.dispose()
      observer.disconnect()
      for (const image of images) {
        image.removeEventListener('load', sync)
        image.removeEventListener('error', sync)
      }
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
      if (playback.sync === sync) playback.sync = null
      delete root.dataset.johnLoop
      delete root.dataset.johnPose
    }
  }, [rootRef, identity, poseDurationMs, fadeDurationMs])
}
