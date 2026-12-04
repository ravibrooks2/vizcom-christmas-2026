import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Drop the confirmation artwork from above the screen, then stop with weight. */
export function useConfirmationSlamMotion(rootRef, holding, { onImpact } = {}) {
  const playbackRef = useRef({ holding, sync: null })
  const completedRef = useRef(false)
  const impactedRef = useRef(false)
  const impactCallbackRef = useRef(onImpact)

  useLayoutEffect(() => { impactCallbackRef.current = onImpact }, [onImpact])

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    return animateConfirmationSlam(root, playbackRef.current, completedRef, impactedRef,
      () => impactCallbackRef.current?.())
  }, [rootRef])
}

/** Imperative lifecycle shared by the hook and its animation tests. */
export function animateConfirmationSlam(root, playback, completedRef, impactedRef, onImpact) {
  const image = root.querySelector('img')
  const app = root.closest('.presentation-app')
  const confetti = Array.from(root.querySelectorAll('[data-confirmation-confetti-piece]'))
  const motion = gsap.matchMedia()

  motion.add({
    reduce: '(prefers-reduced-motion: reduce)',
    animate: '(prefers-reduced-motion: no-preference)',
  }, (context) => {
    let sequence
    let frame = 0
    let disposed = false
    const imageReady = () => !image || Boolean(image.complete && image.naturalWidth)
    const visible = () => !disposed && !playback.holding && !document.hidden && imageReady()
    const reportImpact = () => {
      if (!visible() || impactedRef.current) return
      impactedRef.current = true
      onImpact?.()
    }

    const settle = () => {
      if (!visible()) return
      completedRef.current = true
      root.dataset.confirmationMotion = 'settled'
      gsap.set(root, { autoAlpha: 1, y: 0, rotation: 0, clearProps: 'willChange' })
      if (app) gsap.set(app, { '--impact-shake-x': '0px', '--impact-shake-y': '0px' })
      if (confetti.length) gsap.set(confetti, { autoAlpha: 0, clearProps: 'willChange' })
    }
    if (completedRef.current && visible()) settle()
    else {
      gsap.set(root, { autoAlpha: 0 })
      root.dataset.confirmationMotion = 'waiting'
    }

    context.add('start', () => {
      frame = 0
      if (!visible() || sequence) return
      if (context.conditions.reduce || completedRef.current) {
        settle()
        reportImpact()
        return
      }
      // Measure after the presentation has fitted its canvas. All movement is
      // in local coordinates, so the graphic clears the actual viewport top.
      const bounds = root.getBoundingClientRect()
      const scale = bounds.height / root.offsetHeight || 1
      const startY = -(bounds.bottom + 24) / scale
      const impact = Math.min(root.offsetHeight * 0.025, 2.5 / scale)
      const dropDelay = 0.8
      const dropDuration = 0.5
      const impactAt = dropDelay + dropDuration
      sequence = gsap.timeline({ paused: true, onComplete: settle })
        .set(root, { autoAlpha: 1, y: startY, rotation: 0, willChange: 'transform', immediateRender: false }, dropDelay)
        .to(root, { y: 0, duration: dropDuration, ease: 'power4.in',
          onStart: () => { if (visible()) root.dataset.confirmationMotion = 'dropping' } })
        .to(root, { y: impact, rotation: 0.18, duration: 0.035, ease: 'power1.out',
          onStart: () => {
            if (!visible()) return
            root.dataset.confirmationMotion = 'impact'
            reportImpact()
          } })
        .to(root, { y: -impact * 0.4, rotation: -0.08, duration: 0.05, ease: 'power1.out' })
        .to(root, { y: 0, rotation: 0, duration: 0.07, ease: 'power1.in' })
      if (app) {
        // Move the viewport layers together without touching the canvas's
        // centring/scale transform or the artwork's own landing movement.
        sequence
          .to(app, { '--impact-shake-x': '-7px', '--impact-shake-y': '4px', duration: 0.025, ease: 'power1.out' }, impactAt)
          .to(app, { '--impact-shake-x': '6px', '--impact-shake-y': '-3px', duration: 0.035, ease: 'power1.inOut' }, '>')
          .to(app, { '--impact-shake-x': '-4px', '--impact-shake-y': '2px', duration: 0.035, ease: 'power1.inOut' }, '>')
          .to(app, { '--impact-shake-x': '3px', '--impact-shake-y': '-1px', duration: 0.035, ease: 'power1.inOut' }, '>')
          .to(app, { '--impact-shake-x': '-1.5px', '--impact-shake-y': '0.5px', duration: 0.04, ease: 'power1.inOut' }, '>')
          .to(app, { '--impact-shake-x': '0px', '--impact-shake-y': '0px', duration: 0.045, ease: 'power1.out' }, '>')
      }
      // A single short burst from the badge's lower edges, with varied arcs.
      // These share the slam timeline so pause/resume and cleanup stay exact.
      confetti.forEach((piece, index) => {
        const side = index % 2 ? 1 : -1
        const origin = side * root.offsetWidth * 0.18
        const spread = side * root.offsetWidth * (0.22 + ((index * 17) % 23) / 100)
        const peak = -(root.offsetHeight * 0.75 + root.offsetWidth * ((index * 11) % 10) / 40)
        const landing = root.offsetHeight * (0.5 + (index % 6) * 0.15)
        const turn = (index * 29) % 180
        const rise = 0.22 + (index % 4) * 0.015
        const fall = 0.42 + (index % 3) * 0.02
        const at = impactAt + (index % 4) * 0.018
        sequence
          .set(piece, { autoAlpha: 1, x: origin, y: 0, scale: 0.55, rotation: turn,
            willChange: 'transform, opacity', immediateRender: false }, at)
          .to(piece, { x: origin + spread * 0.55, y: peak, scale: 1,
            rotation: turn + side * 140, duration: rise, ease: 'power2.out' }, at)
          .to(piece, { x: origin + spread, y: landing, scale: 0.8,
            rotation: turn + side * 360, duration: fall, ease: 'power1.in' }, at + rise)
          .to(piece, { autoAlpha: 0, duration: 0.22, ease: 'power1.in' }, at + rise + fall - 0.22)
      })
      sequence.play()
    })

    const sync = () => {
      if (disposed) return
      if (playback.holding || document.hidden) {
        sequence?.pause()
        return
      }
      if (completedRef.current && root.dataset.confirmationMotion === 'settled') return
      if (sequence) sequence.resume()
      else if (imageReady() && !frame) {
        // Layout and cached image decoding can finish in the same commit.
        frame = requestAnimationFrame(() => context.start())
      }
    }
    playback.sync = sync
    image?.addEventListener('load', sync)
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      sequence?.kill()
      image?.removeEventListener('load', sync)
      document.removeEventListener('visibilitychange', sync)
      delete root.dataset.confirmationMotion
      if (playback.sync === sync) playback.sync = null
    }
  }, root)

  return () => motion.revert()
}
