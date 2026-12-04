import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'

export const REDRAW_ARROW_ROTATION_SECONDS = 12
export const REDRAW_ARROW_ENTRANCE_SECONDS = 1.5
export const REDRAW_ARROW_ENTRANCE_TURNS = 3

/** The header rings turn independently of the prize's entrance and docking. */
export function useRedrawArtworkMotion(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current
    const stage = root?.closest('.stage')
    const slide = root?.closest('.view')
    const arrows = Array.from(root?.querySelectorAll('.redraw-artwork-arrow') ?? [])
    if (!stage || !slide || !arrows.length) return

    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const spin = gsap.timeline({ paused: true })
        .to(arrows, {
          rotation: `+=${360 * REDRAW_ARROW_ENTRANCE_TURNS}`,
          transformOrigin: '50% 50%',
          duration: REDRAW_ARROW_ENTRANCE_SECONDS,
          ease: 'none',
        })
        .to(arrows, {
          rotation: '+=360',
          duration: REDRAW_ARROW_ROTATION_SECONDS,
          ease: 'none',
          repeat: -1,
        })
      const sync = () => {
        spin.paused(stage.hidden || document.hidden || stage.getAttribute('aria-hidden') === 'true' ||
          slide.hidden || !slide.classList.contains('active') ||
          arrows.some(image => !image.complete || !image.naturalWidth))
      }
      const observer = new MutationObserver(sync)
      observer.observe(stage, { attributes: true, attributeFilter: ['hidden', 'aria-hidden'] })
      observer.observe(slide, { attributes: true, attributeFilter: ['class', 'hidden'] })
      document.addEventListener('visibilitychange', sync)
      arrows.forEach(image => image.addEventListener('load', sync))
      sync()
      return () => {
        observer.disconnect()
        document.removeEventListener('visibilitychange', sync)
        arrows.forEach(image => image.removeEventListener('load', sync))
      }
    }, root)
    return () => motion.revert()
  }, [rootRef])
}
