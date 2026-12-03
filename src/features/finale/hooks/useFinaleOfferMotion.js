import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { scheduleVisibleReveal } from '../../draw/hooks/scheduleVisibleReveal.js'
import { measureSlideContent } from '../../draw/hooks/useSlideLayout.js'
import { getPrizeSpotlightRect } from '../../draw/model/prizeSpotlight.js'
import {
  canAutoRevealFinaleOffer, FINALE_OFFER_INTRO_DELAY_MS, FINALE_OFFER_MOVE_SECONDS, FINALE_OFFER_FADE_SECONDS,
  getFinaleOfferIntroPose, getFinaleOfferFinalPose,
} from '../model/finaleOfferEntrance.js'

export function scheduleFinaleOfferReveal(onReveal, visibility = document, fadeMs = FINALE_OFFER_FADE_SECONDS * 1000) {
  return scheduleVisibleReveal(onReveal, fadeMs + FINALE_OFFER_INTRO_DELAY_MS, visibility)
}

/** Fade the centred title, then move it and the consistently sized prize together. */
export function useFinaleOfferMotion(stageRef, { slide, state, dispatch }) {
  const playbackRef = useRef({ beat: state.beat, holding: state.holdingMode, sync: null })

  useEffect(() => {
    if (!canAutoRevealFinaleOffer(slide, state)) return
    return scheduleFinaleOfferReveal(() => {
      dispatch({ type: 'AUTO_REVEAL_FINALE_OFFER', slideId: slide.id, beat: state.beat, expectedState: state })
    }, document, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FINALE_OFFER_FADE_SECONDS * 1000)
  }, [slide, state, dispatch])

  useLayoutEffect(() => {
    const playback = playbackRef.current
    Object.assign(playback, { beat: state.beat, holding: state.holdingMode })
    playback.sync?.()
  })

  useLayoutEffect(() => {
    if (slide.id !== 'finale-offer') return
    const stage = stageRef.current
    const view = stage?.querySelector('#finale-offer')
    const content = view?.querySelector('.grand-prize-offer')
    const heading = content?.querySelector('.grand-prize-offer-heading')
    const prize = content?.querySelector('.offer-prize-image')
    const reference = stage?.querySelector('[data-offer-layout-reference]')
    const referenceContent = reference?.querySelector('.slide-content')
    const referenceCard = referenceContent?.querySelector('.prize-card-placement')
    if (!heading || !prize) return

    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      const progress = { value: playback.beat >= 1 ? 1 : 0 }
      const appearance = { value: playback.beat >= 1 || context.conditions.reduce ? 1 : 0 }
      let pose
      let finalPose
      let animation
      let fadeAnimation
      let target
      let disposed = false
      let frame = 0

      context.add('render', () => {
        if (!pose || !finalPose || disposed) return
        const remaining = 1 - progress.value
        gsap.set(heading, {
          x: pose.heading.x * remaining + finalPose.heading.x * progress.value,
          y: pose.heading.y * remaining + finalPose.heading.y * progress.value,
          scale: pose.heading.scale * remaining + finalPose.heading.scale * progress.value,
          opacity: appearance.value, visibility: 'visible',
        })
        gsap.set(prize, {
          x: finalPose.prize.x,
          y: (pose.prizeY + prize.offsetHeight * (finalPose.prize.scale - 1) / 2) * remaining +
            finalPose.prize.y * progress.value,
          scale: finalPose.prize.scale,
          opacity: 1,
          visibility: progress.value > 0 || playback.beat >= 1 ? 'visible' : 'hidden',
        })
        content.dataset.offerMotion = appearance.value < 1 ? 'fading' :
          progress.value === 1 ? 'ready' : progress.value === 0 ? 'intro' : 'moving'
      })
      const render = () => context.render()

      function measure() {
        if (disposed || stage.hidden || document.hidden) return
        if (referenceContent && referenceCard) {
          measureSlideContent(reference, referenceContent, window.matchMedia('(min-width: 801px)').matches)
        }
        pose = getFinaleOfferIntroPose(view, content, heading, prize)
        const target = referenceCard && getPrizeSpotlightRect(referenceCard, referenceContent, reference)
        finalPose = getFinaleOfferFinalPose(view, content, heading, prize, target)
        render()
      }

      context.add('sync', (immediate = false) => {
        if (disposed) return
        const next = playback.beat >= 1 ? 1 : 0
        if (next !== target) {
          target = next
          animation?.kill()
          animation = null
          if (next === 1) {
            fadeAnimation?.kill()
            fadeAnimation = null
            appearance.value = 1
          }
          if (immediate || context.conditions.reduce) {
            progress.value = next
          } else {
            animation = gsap.to(progress, {
              value: next,
              duration: FINALE_OFFER_MOVE_SECONDS,
              ease: 'power3.inOut',
              paused: true,
              onUpdate: render,
            })
          }
        }
        if (playback.holding || stage.hidden || document.hidden) {
          animation?.pause()
          fadeAnimation?.pause()
          return
        }
        if (!pose) measure()
        render()
        animation?.resume()
        fadeAnimation?.resume()
      })

      const sync = () => context.sync()
      playback.sync = sync
      if (appearance.value < 1) {
        fadeAnimation = gsap.to(appearance, {
          value: 1, duration: FINALE_OFFER_FADE_SECONDS, ease: 'power2.out',
          paused: true, onUpdate: render,
        })
      }
      measure()
      context.sync(true)
      const scheduleMeasure = () => {
        if (disposed || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          measure()
          sync()
        })
      }
      scheduleMeasure()
      const sizes = new ResizeObserver(scheduleMeasure)
      for (const element of [stage, content, heading]) sizes.observe(element)
      if (referenceContent) sizes.observe(referenceContent)

      // Refit when the canvas scale changes, without reacting to the rotating border.
      const layoutSignature = () => [
        stage.style.getPropertyValue('--presentation-viewport-scale'),
        view.style.getPropertyValue('--slide-fit-scale'),
        view.style.getPropertyValue('--slide-fit-offset'),
        stage.className, content.className, content.style.transform,
      ].join(';')
      let layoutKey = layoutSignature()
      const layout = new MutationObserver(() => {
        const nextKey = layoutSignature()
        if (nextKey === layoutKey) return
        layoutKey = nextKey
        scheduleMeasure()
      })
      for (const element of [stage, view, content]) {
        layout.observe(element, { attributes: true, attributeFilter: ['style', 'class'] })
      }
      document.addEventListener('visibilitychange', sync)
      window.addEventListener('resize', scheduleMeasure)
      document.fonts?.ready.then(scheduleMeasure)

      return () => {
        disposed = true
        animation?.kill()
        fadeAnimation?.kill()
        cancelAnimationFrame(frame)
        sizes.disconnect()
        layout.disconnect()
        document.removeEventListener('visibilitychange', sync)
        window.removeEventListener('resize', scheduleMeasure)
        delete content.dataset.offerMotion
        if (playback.sync === sync) playback.sync = null
      }
    }, view)

    return () => motion.revert()
  }, [stageRef, slide.id])
}
