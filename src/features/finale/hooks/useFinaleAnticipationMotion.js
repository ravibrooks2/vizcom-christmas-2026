import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Reveal the headline first, then Matt and the reindeer as one composition. */
export function useFinaleAnticipationMotion(rootRef, holding) {
  const playbackRef = useRef({ holding, sync: null })
  const completedRef = useRef(false)

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const heading = root.querySelector('.finale-anticipation-heading')
    const artwork = root.querySelector('.finale-anticipation-artwork')
    const image = artwork.querySelector('img')
    const stage = root.closest('.stage')
    const playback = playbackRef.current
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let entrance
      let frame = 0
      let readinessTimeout
      let disposed = false
      let imageReady = image.complete

      context.add('settle', () => {
        completedRef.current = true
        root.dataset.anticipationPhase = 'settled'
        gsap.set([heading, artwork], { autoAlpha: 1, clearProps: 'willChange' })
      })
      if (context.conditions.reduce || completedRef.current) {
        context.settle()
        return () => { delete root.dataset.anticipationPhase }
      }

      root.dataset.anticipationPhase = 'waiting'
      gsap.set([heading, artwork], { autoAlpha: 0, willChange: 'opacity' })
      entrance = gsap.timeline({ paused: true, onComplete: () => context.settle() })
        .to(heading, { autoAlpha: 1, duration: .65, ease: 'power2.out',
          onStart: () => { root.dataset.anticipationPhase = 'headline' } })
        .to(artwork, { autoAlpha: 1, duration: .8, ease: 'power2.out',
          onStart: () => { root.dataset.anticipationPhase = 'characters' } })

      const sync = () => {
        if (disposed) return
        const paused = playback.holding || document.hidden || stage?.hidden ||
          stage?.getAttribute('aria-hidden') === 'true' || getComputedStyle(root).visibility === 'hidden' || !imageReady
        entrance.paused(Boolean(paused))
      }
      const scheduleSync = () => {
        if (disposed || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          sync()
        })
      }
      const ready = () => {
        if (disposed) return
        imageReady = true
        clearTimeout(readinessTimeout)
        scheduleSync()
      }
      playback.sync = sync
      image.addEventListener('load', ready)
      image.addEventListener('error', ready)
      document.addEventListener('visibilitychange', sync)
      if (!imageReady) {
        readinessTimeout = setTimeout(ready, 1200)
        void Promise.resolve().then(() => image.decode?.()).then(ready, ready)
      }
      scheduleSync()

      return () => {
        disposed = true
        cancelAnimationFrame(frame)
        clearTimeout(readinessTimeout)
        entrance.kill()
        image.removeEventListener('load', ready)
        image.removeEventListener('error', ready)
        document.removeEventListener('visibilitychange', sync)
        delete root.dataset.anticipationPhase
        if (playback.sync === sync) playback.sync = null
      }
    }, root)

    return () => motion.revert()
  }, [rootRef])
}
