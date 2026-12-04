import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { getPrizeSpotlightPose } from '../model/prizeSpotlight.js'

export const PRIZE_DOCK_DURATION_SECONDS = 0.8
export const PRIZE_ENTRY_GAP_SECONDS = 0.1

/** Keep spotlight transforms separate from the card's shared reveal animation. */
export function usePrizeSpotlightMotion(stageRef, { slideId, spotlight, transition, holding, onReady }) {
  const playbackRef = useRef({ spotlight, transition, holding, onReady, sync: null })

  useLayoutEffect(() => {
    const playback = playbackRef.current
    Object.assign(playback, { spotlight, transition, holding, onReady })
    playback.sync?.()
  })

  useLayoutEffect(() => {
    const stage = stageRef.current
    const slide = stage?.querySelector('.view.active')
    const content = slide?.querySelector('.slide-content')
    const card = content?.querySelector('.prize-card-placement')
    if (!card) return
    const redrawScale = (scale) => card.classList.contains('redraw-prize-placement')
      ? { '--prize-spotlight-scale': scale }
      : {}

    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let animation
      let mode
      let pending
      let poseKey
      let disposed = false

      context.add('sync', (immediate = false) => {
        if (disposed) return
        const nextMode = playback.transition ? 'docking' : playback.spotlight ? 'spotlight' : 'default'
        const changed = nextMode !== mode || pending !== playback.transition
        if (changed) {
          animation?.kill()
          animation = null
          poseKey = null
          mode = nextMode
          pending = playback.transition
        }

        if (playback.holding || stage.hidden || document.hidden) {
          animation?.pause()
          return
        }

        if (mode === 'spotlight') {
          const pose = getPrizeSpotlightPose(card, content, slide)
          const key = pose && JSON.stringify(pose)
          if (pose && key !== poseKey) {
            poseKey = key
            animation?.kill()
            animation = null
            const properties = { ...pose, ...redrawScale(pose.scale) }
            if (immediate || context.conditions.reduce) gsap.set(card, properties)
            else animation = gsap.to(card, { ...properties, duration: 0.65, ease: 'power3.out', overwrite: true })
          }
        } else if (mode === 'docking' && !animation) {
          const token = pending
          const complete = playback.onReady
          animation = gsap.timeline()
            .to(card, {
              x: 0, y: 0, scale: 1, ...redrawScale(1),
              duration: context.conditions.reduce ? 0 : PRIZE_DOCK_DURATION_SECONDS,
              ease: 'power3.inOut',
              overwrite: true,
            })
            .call(() => {
              if (mode === 'docking' && pending === token && playback.transition === token &&
                !playback.holding && !stage.hidden && !document.hidden) complete?.()
            }, undefined, `+=${PRIZE_ENTRY_GAP_SECONDS}`)
        } else if (mode === 'default' && poseKey !== 'default') {
          gsap.set(card, { x: 0, y: 0, scale: 1, ...redrawScale(1) })
          poseKey = 'default'
        }
        animation?.resume()
      })

      const sync = () => context.sync()
      playback.sync = sync
      context.sync(true)
      let frame = 0
      const scheduleSync = () => {
        if (disposed || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          sync()
        })
      }
      scheduleSync()
      const observer = new ResizeObserver(scheduleSync)
      observer.observe(stage)
      observer.observe(content)
      const ancestors = [stage, slide, content]
      const layoutSignature = () => [
        stage.style.getPropertyValue('--presentation-viewport-scale'),
        slide.style.getPropertyValue('--slide-fit-scale'),
        slide.style.getPropertyValue('--slide-fit-offset'),
        ...ancestors.map((element) => `${element.className}|${element.style.transform}`),
      ].join(';')
      let layoutKey = layoutSignature()
      const layoutChanges = new MutationObserver(() => {
        const nextKey = layoutSignature()
        // Reacting to the border animation would keep restarting the move.
        if (nextKey === layoutKey) return
        layoutKey = nextKey
        scheduleSync()
      })
      for (const element of ancestors) {
        layoutChanges.observe(element, { attributes: true, attributeFilter: ['style', 'class'] })
      }
      document.addEventListener('visibilitychange', sync)
      window.addEventListener('resize', scheduleSync)
      document.fonts?.ready.then(scheduleSync)

      return () => {
        disposed = true
        animation?.kill()
        cancelAnimationFrame(frame)
        observer.disconnect()
        layoutChanges.disconnect()
        document.removeEventListener('visibilitychange', sync)
        window.removeEventListener('resize', scheduleSync)
        if (playback.sync === sync) playback.sync = null
      }
    }, slide)

    return () => motion.revert()
  }, [stageRef, slideId])
}
