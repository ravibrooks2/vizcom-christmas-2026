import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { GRAND_PRIZE_BORDER_ROTATION_SECONDS, PRIZE_BORDER_ROTATION_SECONDS } from './slideMotionTiming.js'

export function usePrizeBorderMotion(stageRef, { slideId, holding }) {
  const playbackRef = useRef({ holding, sync: null })

  // Keep the phase when reveals, number entry, or holding mode change.
  useLayoutEffect(() => {
    const playback = playbackRef.current
    playback.holding = holding
    playback.sync?.()
  })

  useLayoutEffect(() => {
    const stage = stageRef.current
    const slide = stage?.querySelector('.view.active')
    if (!slide) return
    const borders = Array.from(slide.querySelectorAll('.prize-card-image, .offer-prize-image'))
    if (!borders.length) return
    const grandBorders = borders.filter((border) => border.classList.contains('grand-prize-frame'))

    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      // Reveal updates kill tweens on cards; keep their inherited angle on the slide.
      const spin = gsap.fromTo(slide, { '--prize-border-angle': '0deg' }, {
        '--prize-border-angle': '360deg',
        duration: PRIZE_BORDER_ROTATION_SECONDS,
        ease: 'none',
        repeat: -1,
        paused: true,
      })
      // Give the grand artwork its own speed while winner frames keep theirs.
      const grandSpin = grandBorders.length ? gsap.fromTo(slide, { '--grand-prize-border-angle': '0deg' }, {
        '--grand-prize-border-angle': '360deg',
        duration: GRAND_PRIZE_BORDER_ROTATION_SECONDS,
        ease: 'none',
        repeat: -1,
        paused: true,
      }) : null

      const sync = () => {
        const visible = borders.some((border) => border.classList.contains('in'))
        spin.paused(playback.holding || stage.hidden || document.hidden || !visible)
        const grandVisible = grandBorders.some((border) => border.classList.contains('in'))
        grandSpin?.paused(playback.holding || stage.hidden || document.hidden || !grandVisible)
      }
      playback.sync = sync
      sync()
      document.addEventListener('visibilitychange', sync)
      return () => {
        document.removeEventListener('visibilitychange', sync)
        if (playback.sync === sync) playback.sync = null
      }
    }, slide)

    return () => motion.revert()
  }, [stageRef, slideId])
}
