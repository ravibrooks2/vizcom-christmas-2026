import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { SLIDE_FADE_DURATION_SECONDS } from './slideMotionTiming.js'

// Share timing across fades, non-prize intro movement, and subsequent reveals.
const slideMotion = { duration: SLIDE_FADE_DURATION_SECONDS, ease: 'power3.out' }
const revealRise = 16

function prizeRiseDistance(element) {
  const bounds = element.getBoundingClientRect()
  const scale = bounds.height / element.offsetHeight || 1
  return Math.max(0, (window.innerHeight + 32 - bounds.top) / scale)
}

function prizeBounceDistance(element) {
  const scale = element.getBoundingClientRect().height / element.offsetHeight || 1
  return Math.min(element.offsetHeight * 0.025, 24 / scale)
}

function hiddenPosition(element) {
  if (element.matches('.prize-round [data-intro], .prize-round .slide-heading')) return { xPercent: 0, y: 0 }
  if (element.matches('.prize-round .prize-card') && Number(element.dataset.revealDelay) > 0) return { xPercent: 0, y: 0 }
  if (element.matches('.prize-round .prize-card')) return { xPercent: -110, y: 0 }
  if (element.matches('.prize-round .winner')) return { xPercent: 110, y: 0 }
  if (element.matches('.winner-photo-reveal')) return { xPercent: 0, y: 0 }
  return { xPercent: 0, y: revealRise }
}

export function useSlideMotion(stageRef, { slideId, holding }) {
  const controllerRef = useRef(null)

  useLayoutEffect(() => {
    const slide = stageRef.current?.querySelector('.view.active')
    if (!slide) return
    const intro = slide.querySelector('[data-intro]')
    const isPrize = slide.classList.contains('prize-round')
    // The Fast 7 gallery owns its staggered card entrance and border gleams.
    const reveals = Array.from(slide.querySelectorAll('.reveal:not([data-gallery-card])'))
    if (!intro && !reveals.length) return

    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      const visibleStates = new Map()
      const animations = new Map()

      // Register later updates with the context too, so cleanup owns every tween.
      context.add('sync', (immediate = false) => {
        const paused = stageRef.current?.hidden || document.hidden
        for (const animation of animations.values()) {
          if (paused) animation.pause()
          else animation.resume()
        }
        if (paused) return

        function update(element, visible, properties, fadeOnMount = false) {
          let delay = visible ? Math.max(0, Number(element.dataset.revealDelay) || 0) : 0
          // Reduced motion skips the text fade, retaining the gap after it.
          if (context.conditions.reduce && isPrize && element.matches('.prize-card') && delay) {
            delay = Math.max(0, delay - slideMotion.duration)
          }
          const previous = visibleStates.get(element)
          if (previous?.visible === visible && previous.delay === delay && (!immediate || delay)) return
          const entryFade = fadeOnMount && visible && !visibleStates.has(element)
          visibleStates.set(element, { visible, delay })
          const instant = element.hasAttribute('data-reveal-instant') || context.conditions.reduce || (immediate && !entryFade)
          // Cancel pending captions when reversing a reveal or leaving the slide.
          animations.get(element)?.kill()
          gsap.killTweensOf(element)
          animations.delete(element)
          const prizeImage = isPrize && element.matches('.prize-card')
          if (prizeImage && visible && previous?.delay > 0 && !delay) {
            // Next cancels the entrance; the outer wrapper handles docking.
            gsap.set(element, { ...properties, overwrite: true })
            return
          }
          if (delay || entryFade) {
            gsap.set(element, { autoAlpha: 0, ...hiddenPosition(element) })
          }
          if (prizeImage && visible && delay && !context.conditions.reduce) {
            const entrance = gsap.timeline({ delay })
              // Resolve geometry after the outer wrapper reaches its large pose.
              .set(element, { autoAlpha: 1, xPercent: 0,
                y: () => prizeRiseDistance(element), immediateRender: false })
              .to(element, { y: () => -prizeBounceDistance(element), duration: 0.7, ease: 'power3.out' })
              .to(element, { y: 0, duration: 0.16, ease: 'power1.in' })
              .to(element, { y: () => -prizeBounceDistance(element) * 0.25, duration: 0.11, ease: 'power1.out' })
              .to(element, { y: 0, duration: 0.08, ease: 'power1.in' })
            animations.set(element, entrance)
            return
          }
          if (instant && !delay) {
            gsap.set(element, { ...properties, overwrite: true })
          } else {
            animations.set(element, gsap.to(element, {
              ...slideMotion,
              ...properties,
              duration: instant ? 0 : slideMotion.duration,
              delay,
              overwrite: true,
            }))
          }
        }

        if (intro) {
          if (isPrize) {
            update(intro, true, { autoAlpha: 1, '--intro-position': 0 }, true)
          } else {
            const centered = slide.classList.contains('intro-only')
            // Layout owns the measured offset; GSAP owns progress between its ends.
            update(intro, centered, { '--intro-position': centered ? 1 : 0 })
          }
        }
        for (const element of reveals) {
          // React owns visibility rules, including whether a winner exists.
          const visible = element.classList.contains('in')
          update(element, visible, {
            autoAlpha: visible ? 1 : 0,
            ...(visible ? { xPercent: 0, y: 0 } : hiddenPosition(element)),
          }, isPrize && (element.matches('.slide-heading') ||
            (element.matches('.prize-card') && Number(element.dataset.revealDelay) > 0)))
        }
      })

      controllerRef.current = context
      context.sync(true)
      const syncVisibility = () => context.sync()
      document.addEventListener('visibilitychange', syncVisibility)
      return () => {
        document.removeEventListener('visibilitychange', syncVisibility)
        controllerRef.current = null
      }
    }, slide)

    return () => motion.revert()
  }, [stageRef, slideId])

  // Check rendered visibility after commits, and tween only targets that changed.
  // Unrelated updates such as typing a winner number cannot restart animations.
  useLayoutEffect(() => {
    controllerRef.current?.sync(Boolean(holding))
  })
}
