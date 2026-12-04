import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { FINALE_OFFER_FADE_SECONDS } from '../model/finaleOfferEntrance.js'

export const GRAND_PRIZE_INTRO_FADE_SECONDS = 0.65
export const GRAND_PRIZE_SHIMMER_SECONDS = 1.6

/** Ambient effects never own the heading or prize's reveal transforms. */
export function useGrandPrizeIntroMotion(stageRef, { slide, state }) {
  const grandWinnerVisible = slide.presentation === 'grand-prize-offer' &&
    Boolean(state.finale.grandWinner) && state.beat >= 3 && !state.dialog
  const playbackRef = useRef({ beat: state.beat, holding: state.holdingMode, sync: null })

  useLayoutEffect(() => {
    Object.assign(playbackRef.current, { beat: state.beat, holding: state.holdingMode })
    playbackRef.current.sync?.()
  })

  useLayoutEffect(() => {
    if (slide.type !== 'offer' && slide.presentation !== 'grand-prize-offer') return
    const stage = stageRef.current
    const view = stage?.querySelector(`#${slide.id}`)
    const atmosphere = view?.querySelector('.grand-prize-atmosphere')
    const beams = Array.from(view?.querySelectorAll('.grand-prize-intro-beam') || [])
    const dust = Array.from(view?.querySelectorAll('.grand-prize-dust-mote') || [])
    const shimmer = view?.querySelector('.grand-prize-title-shimmer')
    const glints = Array.from(view?.querySelectorAll('.grand-prize-intro-glint') || [])
    if (!stage || !atmosphere || !shimmer) return
    const targets = [...beams, ...dust, shimmer, ...glints]
    const playback = playbackRef.current
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let mode
      let transition
      let disposed = false
      const ambientLoops = []
      const introLoops = []
      const paused = () => Boolean(playback.holding || stage.hidden || document.hidden)
      const number = (target, property) => Number(gsap.getProperty(target, property)) || 0
      const capture = () => dust.map((target) => ({ target, properties: {
        autoAlpha: number(target, 'opacity'), x: number(target, 'x'), y: number(target, 'y'),
      } }))

      gsap.set(targets, { autoAlpha: 0 })
      if (context.conditions.reduce) {
        atmosphere.dataset.introAtmosphere = 'reduced'
        return () => { delete atmosphere.dataset.introAtmosphere }
      }

      beams.forEach((beam, index) => {
        const direction = index ? 1 : -1
        const outer = direction * 22
        gsap.set(beam, { rotation: outer, transformOrigin: '50% 0%' })
        ambientLoops.push(gsap.to(beam, { autoAlpha: index ? 0.48 : 0.56, duration: 1.1,
          delay: FINALE_OFFER_FADE_SECONDS, ease: 'sine.out', paused: true }))
        ambientLoops.push(gsap.timeline({ paused: true, repeat: -1, delay: FINALE_OFFER_FADE_SECONDS })
          .to(beam, { rotation: direction * 8, duration: 5.5 + index * 0.5, ease: 'sine.inOut' })
          .to(beam, { rotation: outer, duration: 5.5 + index * 0.5, ease: 'sine.inOut' }))
      })

      const travel = Math.min(170, Math.max(36, view.offsetHeight * 0.07))
      dust.forEach((mote, index) => {
        const drift = ((index % 5) - 2) * 15
        const duration = 10 + (index % 5) * 1.2
        const alpha = 0.2 + (index % 4) * 0.055
        introLoops.push(gsap.timeline({ paused: true, repeat: -1,
          delay: FINALE_OFFER_FADE_SECONDS + (index * 1.73) % 8.7 })
          .fromTo(mote, { x: 0, y: travel * 0.35, autoAlpha: 0 },
            { x: drift * 0.4, y: -travel * 0.3, autoAlpha: alpha,
              duration: duration * 0.38, ease: 'sine.out', immediateRender: false })
          .to(mote, { x: drift, y: -travel, autoAlpha: 0,
            duration: duration * 0.62, ease: 'sine.inOut' }))
      })

      ambientLoops.push(gsap.timeline({ paused: true, repeat: -1, repeatDelay: 4.9, delay: 1.8 })
        .set(shimmer, { backgroundPosition: '160% 0%', autoAlpha: 0 })
        .to(shimmer, { autoAlpha: 0.65, duration: 0.12 }, 0)
        .to(shimmer, { backgroundPosition: '-60% 0%', duration: GRAND_PRIZE_SHIMMER_SECONDS, ease: 'none' }, 0)
        .to(shimmer, { autoAlpha: 0, duration: 0.2 }, 1.4))

      glints.forEach((glint, index) => {
        ambientLoops.push(gsap.timeline({ paused: true, repeat: -1, repeatDelay: 5.8 + index * 1.2,
          delay: 3.1 + index * 1.7 })
          .fromTo(glint, { autoAlpha: 0, scale: 0.6, rotation: 0 },
            { autoAlpha: 0.8, scale: 1, duration: 0.3, ease: 'sine.out', immediateRender: false })
          .to(glint, { autoAlpha: 0, scale: 1.25, rotation: 16, duration: 0.5, ease: 'sine.in' }))
      })
      const loops = [...ambientLoops, ...introLoops]
      let introPose = capture()

      context.add('changeMode', (next, immediate) => {
        const previous = mode
        const restoringIntro = previous === 'intro' && Boolean(transition)
        mode = next
        transition?.kill()
        transition = null
        // Only the introductory dust fades; lights and title highlights keep their phase.
        introLoops.forEach((loop) => loop.pause())
        atmosphere.dataset.introAtmosphere = next
        if (next === 'revealed') {
          if (previous === 'intro' && !restoringIntro) introPose = capture()
          if (immediate) {
            gsap.set(dust, { autoAlpha: 0 })
          } else {
            transition = gsap.timeline({ paused: true, onComplete: () => {
              transition = null
            } })
              .to(dust, { autoAlpha: 0, duration: GRAND_PRIZE_INTRO_FADE_SECONDS,
                ease: 'power2.out', overwrite: false }, 0)
          }
        } else {
          if (!immediate && previous) {
            transition = gsap.timeline({ paused: true, onComplete: () => {
              transition = null
              if (!disposed && mode === 'intro' && !paused()) introLoops.forEach((loop) => loop.resume())
            } })
            introPose.forEach(({ target, properties }) => transition.to(target, {
              ...properties, duration: 0.55, ease: 'power2.inOut', overwrite: false,
            }, 0))
          }
        }
      })

      context.add('sync', (immediate = false) => {
        if (disposed) return
        const next = playback.beat >= 1 ? 'revealed' : 'intro'
        if (mode !== next) context.changeMode(next, immediate)
        if (paused()) {
          transition?.pause()
          loops.forEach((loop) => loop.pause())
          return
        }
        ambientLoops.forEach((loop) => loop.resume())
        if (transition) transition.resume()
        else if (mode === 'intro') introLoops.forEach((loop) => loop.resume())
      })
      const sync = () => context.sync()
      playback.sync = sync
      context.sync(true)
      document.addEventListener('visibilitychange', sync)
      const visibility = new MutationObserver(sync)
      visibility.observe(stage, { attributes: true, attributeFilter: ['hidden'] })

      return () => {
        disposed = true
        transition?.kill()
        loops.forEach((loop) => loop.kill())
        document.removeEventListener('visibilitychange', sync)
        visibility.disconnect()
        delete atmosphere.dataset.introAtmosphere
        if (playback.sync === sync) playback.sync = null
      }
    }, view)

    return () => motion.revert()
  }, [stageRef, slide.id, grandWinnerVisible])
}
