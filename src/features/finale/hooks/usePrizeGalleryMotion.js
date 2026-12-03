import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Stagger the prizes into place, then gently sway only the featured coffee machine. */
export function usePrizeGalleryMotion(rootRef) {
  const enteredRef = useRef(false)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cards = Array.from(root.querySelectorAll('[data-gallery-card]'))
    if (!cards.length) return
    const stage = root.closest('.stage')
    const ribbonRoot = root.closest('[data-ribbon-entrance]')
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      // Preferences can change while this slide stays mounted; do not replay it.
      if (context.conditions.reduce) {
        enteredRef.current = true
        gsap.set(cards, { autoAlpha: 1, clearProps: 'transform,transformOrigin,willChange' })
        return
      }

      let disposed = false
      let ready = false
      let decodeTimeout

      // Wait until the entrance releases every card's transform before swaying.
      const sways = cards.filter((card) => card.hasAttribute('data-gallery-featured')).map((card, index) => {
        const angle = index % 2 ? 1.5 : -1.5
        const duration = 3.4 + index * 0.4
        const sway = gsap.timeline({ paused: true, delay: index * 0.18 })
        sway.to(card, {
          rotation: angle,
          duration: duration / 2,
          ease: 'sine.out',
          transformOrigin: '50% 50%',
          immediateRender: false,
          force3D: false,
        }).to(card, {
          rotation: -angle,
          duration,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          immediateRender: false,
          force3D: false,
        })
        return sway
      })

      const releaseCard = (card) => {
        // Release the temporary transform after each card lands.
        gsap.set(card, { clearProps: 'transform,transformOrigin,willChange' })
      }
      const entrance = gsap.timeline({ paused: true })
      if (enteredRef.current) {
        gsap.set(cards, { autoAlpha: 1, clearProps: 'transform,transformOrigin,willChange' })
      } else {
        gsap.set(cards, { willChange: 'transform, opacity' })
        cards.forEach((card, index) => {
          const featured = card.hasAttribute('data-gallery-featured')
          entrance.fromTo(card, {
            autoAlpha: 0,
            y: featured ? 76 : 64,
            scale: featured ? 0.94 : 0.965,
            transformOrigin: '50% 70%',
          }, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: featured ? 0.78 : 0.64,
            ease: featured ? 'back.out(1.35)' : 'back.out(1)',
            onComplete: () => releaseCard(card),
          }, 0.1 + index * 0.11)
        })
        entrance.eventCallback('onComplete', () => {
          enteredRef.current = true
          sync()
        })
      }

      const sync = () => {
        if (disposed) return
        const ribbonReady = !ribbonRoot || ribbonRoot.dataset.ribbonReady === 'true'
        const paused = !ready || !ribbonReady || document.hidden || stage?.hidden || stage?.getAttribute('aria-hidden') === 'true'
        entrance.paused(paused)
        for (const sway of sways) sway.paused(paused || !enteredRef.current)
      }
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
      if (images.every((image) => image.complete)) finishDecode()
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
        entrance.kill()
        for (const sway of sways) sway.kill()
      }
    }, root)

    // Revert restores the initial inline styles during navigation and Strict Mode.
    return () => motion.revert()
  }, [rootRef])
}
