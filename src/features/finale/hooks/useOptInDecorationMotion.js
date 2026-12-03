import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

// One short timeline lifts the selected card, then brings its stickers into place.
const entrances = {
  rocket: { at: 0.05, duration: 0.4, x: -10, y: 24, scale: 0.55, turn: -14, origin: '50% 85%' },
  ribbon: { at: 0.12, duration: 0.38, x: 0, y: 12, scale: 0.6, turn: -4, origin: '50% 50%' },
  ticket: { at: 0.19, duration: 0.36, x: 0, y: -14, scale: 0.55, turn: -16, origin: '50% 50%' },
  chip: { at: 0.26, duration: 0.5, x: 16, y: -16, scale: 0.3, turn: -300, origin: '50% 50%' },
  gift: { at: 0.35, duration: 0.4, x: 10, y: 16, scale: 0.5, turn: 18, origin: '50% 50%' },
}

export function useOptInDecorationMotion(rootRef, { selected, holding, onExited }) {
  const playbackRef = useRef({ selected, holding, onExited, sync: null })
  const shownRef = useRef(false)

  useLayoutEffect(() => {
    const playback = playbackRef.current
    playback.selected = selected
    playback.holding = holding
    playback.onExited = onExited
    playback.sync?.()
  }, [selected, holding, onExited])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const card = root.closest('.decision-card')
    const playback = playbackRef.current
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      if (context.conditions.reduce) {
        // No hidden initial pose or exit delay for reduced-motion preferences.
        shownRef.current = true
        const sync = () => {
          if (playback.selected) root.hidden = false
          else if (!playback.holding && !document.hidden) {
            root.hidden = true
            playback.onExited?.()
          }
        }
        playback.sync = sync
        document.addEventListener('visibilitychange', sync)
        sync()
        return () => {
          document.removeEventListener('visibilitychange', sync)
          if (playback.sync === sync) playback.sync = null
        }
      }

      const stickers = Array.from(root.querySelectorAll('[data-opt-in-sticker]'))
      const elements = card ? [card, ...stickers] : stickers
      const sequence = gsap.timeline({ paused: true })
      const prepare = () => {
        gsap.set(stickers, { willChange: 'transform, opacity' })
        if (card) gsap.set(card, { willChange: 'transform' })
      }
      if (card) {
        // Both ends rest at zero, so reversing never snaps the card back.
        sequence.to(card, {
          keyframes: [
            { y: -18, duration: 0.16, ease: 'power2.out' },
            { y: 0, duration: 0.16, ease: 'power2.in' },
            { y: -4, duration: 0.07, ease: 'power1.out' },
            { y: 0, duration: 0.07, ease: 'power1.in' },
          ],
          force3D: false,
        }, 0)
      }
      for (const sticker of stickers) {
        const entrance = entrances[sticker.dataset.optInSticker]
        if (!entrance) continue
        // Keep the authored ticket, chip and gift tilts after their entrance.
        const rotation = Number(gsap.getProperty(sticker, 'rotation')) || 0
        sequence.fromTo(sticker, {
          opacity: 0,
          x: entrance.x,
          y: entrance.y,
          scale: entrance.scale,
          rotation: rotation + entrance.turn,
          transformOrigin: entrance.origin,
        }, {
          opacity: 1, x: 0, y: 0, scale: 1, rotation,
          duration: entrance.duration,
          ease: sticker.dataset.optInSticker === 'chip' ? 'back.out(1)' : 'back.out(1.7)',
          force3D: 'auto',
        }, entrance.at)
      }

      sequence.eventCallback('onComplete', () => {
        shownRef.current = true
        // Keep the timeline's final pose so it can reverse, but release layers.
        gsap.set(elements, { clearProps: 'willChange' })
      })
      const finishExit = () => {
        if (playback.selected) return
        sequence.pause()
        // React may remove this layer on a later paint. Keep its exited pose
        // hidden until then; clearing opacity here would briefly reveal it.
        root.hidden = true
        gsap.set(elements, { clearProps: 'willChange' })
        playback.onExited?.()
      }
      sequence.eventCallback('onReverseComplete', finishExit)
      // Changing motion preferences must not replay artwork already shown.
      if (shownRef.current) sequence.progress(1, true).pause()

      const sync = () => {
        // A rapid reselection can retain this same mounted decoration layer.
        if (playback.selected) root.hidden = false
        if (playback.holding || document.hidden) {
          sequence.pause()
        } else if (playback.selected) {
          if (sequence.progress() >= 1) {
            sequence.pause().reversed(false)
            gsap.set(elements, { clearProps: 'willChange' })
            return
          }
          prepare()
          sequence.timeScale(1).play()
        } else if (sequence.time() <= 0.00001) {
          // reverse() at zero does not always emit onReverseComplete.
          finishExit()
        } else {
          prepare()
          sequence.timeScale(1.2).reverse()
        }
      }
      playback.sync = sync
      document.addEventListener('visibilitychange', sync)
      sync()

      return () => {
        document.removeEventListener('visibilitychange', sync)
        if (playback.sync === sync) playback.sync = null
      }
    }, root)

    // Rapid deselection, navigation and Strict Mode cannot leave old tweens running.
    return () => {
      motion.revert()
      // Nested keyframes can restore an identity transform during their revert.
      if (card) gsap.set(card, { clearProps: 'transform,transformOrigin,willChange' })
    }
  }, [rootRef])
}
