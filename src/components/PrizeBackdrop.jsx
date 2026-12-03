import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Show a slide background or dim the decorations independently of the winner. */
export function PrizeBackdrop({ visible, image, mobileImage }) {
  const rootRef = useRef(null)
  const visibleRef = useRef(visible)
  const controllerRef = useRef(null)

  useLayoutEffect(() => {
    visibleRef.current = visible
    controllerRef.current?.sync()
  }, [visible])

  useLayoutEffect(() => {
    const root = rootRef.current
    const app = root?.closest('.presentation-app')
    if (!app) return
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      context.add('sync', (immediate = false) => {
        gsap.to(app, {
          '--prize-focus': visibleRef.current ? 1 : 0,
          duration: immediate || context.conditions.reduce ? 0 : 0.65,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })

      controllerRef.current = context
      // Preference changes adopt the latest state without replaying the fade.
      context.sync(true)
      return () => {
        if (controllerRef.current === context) controllerRef.current = null
      }
    }, root)

    return () => motion.revert()
  }, [])

  return <div ref={rootRef} className={`prize-backdrop${image ? ' prize-backdrop-image' : ''}`}
    style={image ? {
      '--prize-backdrop-image': `url("${image}")`,
      '--prize-backdrop-mobile-image': mobileImage ? `url("${mobileImage}")` : undefined,
    } : undefined} aria-hidden="true" />
}
