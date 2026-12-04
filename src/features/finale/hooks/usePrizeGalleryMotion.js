import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Reveal only requested prizes, keeping the newest settled card gently moving. */
export function usePrizeGalleryMotion(rootRef, { beat = 0 } = {}) {
  const enteredRef = useRef(new Set())
  const playbackRef = useRef({ beat, sync: null })

  useLayoutEffect(() => {
    playbackRef.current.beat = beat
    playbackRef.current.sync?.()
  }, [beat])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cards = Array.from(root.querySelectorAll('[data-gallery-card]'))
    if (!cards.length) return
    const stage = root.closest('.stage')
    const ribbonRoot = root.closest('[data-ribbon-entrance]')
    const playback = playbackRef.current
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let disposed = false
      let ready = Boolean(context.conditions.reduce)
      let decodeTimeout
      const states = cards.map((card, index) => ({
        card,
        index: Number.isFinite(Number(card.dataset.galleryIndex)) ? Number(card.dataset.galleryIndex) : index,
        visible: false,
        landed: false,
        entrance: null,
        entranceToken: null,
        rotation: null,
        rotationMode: null,
        rotationToken: null,
      }))
      gsap.set(cards, { autoAlpha: 0, y: 0, scale: 1, rotation: 0, force3D: false })

      function stop(state) {
        state.entrance?.kill()
        state.rotation?.kill()
        state.entrance = null
        state.entranceToken = null
        state.rotation = null
        state.rotationMode = null
        state.rotationToken = null
      }

      function startSway(state) {
        state.rotation?.kill()
        state.rotationMode = 'sway'
        state.rotationToken = null
        const angle = state.index % 2 ? 1.5 : -1.5
        gsap.set(state.card, { transformOrigin: '50% 50%', willChange: 'transform' })
        // Begin at the current angle, including an interrupted return to zero.
        state.rotation = gsap.timeline({ paused: true })
          .to(state.card, { rotation: angle, duration: 1.7, ease: 'sine.out', force3D: false })
          .to(state.card, { rotation: -angle, duration: 3.4, ease: 'sine.inOut', repeat: -1,
            yoyo: true, force3D: false })
      }

      function returnUpright(state) {
        state.rotation?.kill()
        const token = {}
        state.rotationMode = 'return'
        state.rotationToken = token
        state.rotation = gsap.to(state.card, {
          rotation: 0, duration: .45, ease: 'power2.out', paused: true, force3D: false,
          onComplete: () => context.returned(state, token),
        })
      }

      function reveal(state) {
        state.visible = true
        if (enteredRef.current.has(state.index)) {
          state.landed = true
          gsap.set(state.card, { autoAlpha: 1, y: 0, scale: 1, rotation: 0, clearProps: 'willChange' })
          return
        }
        // Retain currently visible cards across media changes without replaying
        // them. Back clears hidden cards so a later Next can reveal them softly.
        enteredRef.current.add(state.index)
        state.landed = false
        const token = {}
        const featured = state.card.hasAttribute('data-gallery-featured')
        state.entranceToken = token
        gsap.set(state.card, { autoAlpha: 0, y: featured ? 120 : 108, scale: featured ? .94 : .965,
          rotation: 0, transformOrigin: '50% 70%', willChange: 'transform, opacity' })
        state.entrance = gsap.timeline({
          paused: true,
          onComplete: () => context.landed(state, token),
        })
          // Opacity has its own non-overshooting curve; it must not clamp to 1
          // early while the movement is still introducing the card.
          .to(state.card, { autoAlpha: 1, duration: .85, ease: 'sine.inOut' }, 0)
          .to(state.card, { y: 0, scale: 1, duration: featured ? 1.15 : 1.08,
            ease: 'power2.inOut', force3D: false }, 0)
      }

      // Callbacks can create new motion long after setup; register every such
      // transition with the context so navigation owns its complete cleanup.
      context.add('landed', (state, token) => {
        if (disposed || !state.visible || state.entranceToken !== token) return
        state.entrance = null
        state.entranceToken = null
        state.landed = true
        gsap.set(state.card, { y: 0, scale: 1, clearProps: 'willChange' })
        context.sync()
      })
      context.add('returned', (state, token) => {
        if (disposed || state.rotationToken !== token) return
        state.rotation = null
        state.rotationMode = null
        state.rotationToken = null
        gsap.set(state.card, { rotation: 0, clearProps: 'willChange' })
      })
      context.add('sync', () => {
        if (disposed) return
        const requested = Number.isFinite(playback.beat) ? Math.floor(playback.beat) : -1
        const newest = states.filter((state) => state.index <= requested).reduce((last, state) =>
          Math.max(last, state.index), -1)
        const ribbonReady = !ribbonRoot || ribbonRoot.dataset.ribbonReady === 'true'
        const paused = !ready || !ribbonReady || document.hidden || stage?.hidden || stage?.getAttribute('aria-hidden') === 'true'
        for (const state of states) {
          const visible = state.index <= requested
          if (!visible) {
            enteredRef.current.delete(state.index)
            if (state.visible || state.entrance || state.rotation) {
              stop(state)
              state.visible = false
              state.landed = false
              // Opacity/visibility preserve the full grid, including on Back.
              gsap.set(state.card, { autoAlpha: 0, y: 0, scale: 1, rotation: 0, clearProps: 'willChange' })
            }
            continue
          }
          if (context.conditions.reduce) {
            stop(state)
            enteredRef.current.add(state.index)
            state.visible = true
            state.landed = true
            gsap.set(state.card, { autoAlpha: 1, y: 0, scale: 1, rotation: 0, clearProps: 'willChange' })
            continue
          }
          if (!state.visible && !paused) reveal(state)
          if (state.visible && state.landed && state.index === newest) {
            if (state.rotationMode !== 'sway') startSway(state)
          } else if (state.rotationMode === 'sway') returnUpright(state)
          state.entrance?.paused(Boolean(paused))
          state.rotation?.paused(Boolean(paused))
        }
      })

      const sync = () => context.sync()
      playback.sync = sync
      const finishDecode = () => {
        if (disposed || ready) return
        ready = true
        clearTimeout(decodeTimeout)
        sync()
      }

      document.addEventListener('visibilitychange', sync)
      const observer = stage || ribbonRoot ? new MutationObserver(sync) : null
      if (stage) observer?.observe(stage, { attributes: true, attributeFilter: ['hidden', 'aria-hidden'] })
      if (ribbonRoot) observer?.observe(ribbonRoot, { attributes: true, attributeFilter: ['data-ribbon-ready'] })

      const images = Array.from(root.querySelectorAll('img'))
      if (ready) sync()
      else if (images.every((image) => image.complete)) finishDecode()
      else {
        // Decoding failures still reveal the card and its accessible fallback.
        decodeTimeout = setTimeout(finishDecode, 1200)
        void Promise.allSettled(images.map((image) => Promise.resolve().then(() => image.decode?.())))
          .then(finishDecode)
      }

      return () => {
        disposed = true
        clearTimeout(decodeTimeout)
        observer?.disconnect()
        document.removeEventListener('visibilitychange', sync)
        states.forEach(stop)
        if (playback.sync === sync) playback.sync = null
      }
    }, root)

    // Revert restores the initial inline styles during navigation and Strict Mode.
    return () => motion.revert()
  }, [rootRef])
}
