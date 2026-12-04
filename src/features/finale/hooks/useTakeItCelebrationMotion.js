import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Introduce the keepsakes, then gently float them alongside the balloons. */
export function useTakeItCelebrationMotion(rootRef, { holding = false, identity }) {
  const playbackRef = useRef({ holding, sync: null })
  const entranceRef = useRef({ identity: null, settled: false })

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (entranceRef.current.identity !== identity) entranceRef.current = { identity, settled: false }
    const entrance = entranceRef.current
    const playback = playbackRef.current
    const letters = root.querySelector('.winner-photo-border--letters')
    const cards = Array.from(root.querySelectorAll('.take-it-mini-card'))
    const balloons = Array.from(root.querySelectorAll('.winner-photo-border--upper-left, .winner-photo-border--lower-right'))
    const confettiGroups = Array.from(root.querySelectorAll('.winner-photo-border--streamers-left, .winner-photo-border--streamers-right, .grand-prize-confetti'))
    const confetti = Array.from(root.querySelectorAll('.grand-prize-confetti-piece'))
    const glints = Array.from(root.querySelectorAll('.grand-prize-frame-glints i'))
    const arrivals = [letters, ...cards].filter(Boolean)
    const images = [...new Set([...arrivals, ...balloons, ...confettiGroups].flatMap((element) => Array.from(element.querySelectorAll('img'))))]
    const stage = root.closest('.stage')
    const view = root.closest('.view')
    const ancestors = []
    for (let element = root.parentElement; element; element = element.parentElement) ancestors.push(element)
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let sequence
      const sways = []
      let balloonSwaysStarted = false
      let cardSwaysStarted = false
      let letterBobStarted = false
      let confettiBobsStarted = false
      let grandAccentsStarted = false
      let frame = 0
      let readinessTimeout
      let disposed = false
      let layoutReady = false
      let imagesReady = images.every((image) => image.complete)

      context.add('settle', (restorePosition = true) => {
        entrance.settled = true
        root.dataset.celebrationPhase = 'settled'
        gsap.set(arrivals, { ...(restorePosition ? { y: 0 } : {}), autoAlpha: 1, clearProps: 'willChange' })
      })

      // Completion survives media-query rebuilds, so live preference changes
      // never replay the entrance. The mirrored balloon PNG remains untouched.
      if (context.conditions.reduce) {
        context.settle()
        gsap.set(balloons, { rotation: 0, clearProps: 'willChange' })
        gsap.set(confetti, { autoAlpha: .8 })
        return () => { delete root.dataset.celebrationPhase }
      }
      if (entrance.settled) context.settle()
      else {
        root.dataset.celebrationPhase = 'waiting'
        gsap.set(arrivals, { y: 0, autoAlpha: 0 })
      }

      function visible() {
        if (playback.holding || document.hidden || stage?.hidden || stage?.getAttribute('aria-hidden') === 'true' ||
          !root.isConnected || !root.getClientRects().length || (view && !view.classList.contains('active'))) return false
        return [root, ...ancestors].every((element) => {
          const style = getComputedStyle(element)
          return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0
        })
      }

      context.add('startEntrance', () => {
        // The root is never rotated or translated by this hook. Its scale gives
        // local distances even when the individual cards retain their ±4° tilt.
        const scale = root.getBoundingClientRect().width / root.offsetWidth
        if (!Number.isFinite(scale) || scale <= 0) return
        gsap.set(arrivals, { y: 0 })
        const margin = Math.max(24, 40 * scale)
        const cardStarts = cards.map((card) => (window.innerHeight + margin - card.getBoundingClientRect().top) / scale)
        const letterStart = letters ? -(letters.getBoundingClientRect().bottom + margin) / scale : 0
        root.dataset.celebrationPhase = 'entering'
        sequence = gsap.timeline({ paused: true, onComplete: () => {
          context.settle(false)
          context.sync()
        } })
        if (letters) sequence
          .set(letters, { y: letterStart, autoAlpha: 1, willChange: 'transform' }, 0)
          .to(letters, { y: 0, duration: .85, ease: 'back.out(1.05)' }, 0)
        cards.forEach((card, index) => {
          const at = .12 + index * .18
          sequence
            .set(card, { y: cardStarts[index], autoAlpha: 1, willChange: 'transform' }, at)
            .to(card, { y: 0, duration: .8, ease: 'power3.out' }, at)
        })
      })

      context.add('startSways', () => {
        balloonSwaysStarted = true
        balloons.forEach((balloon, index) => {
          const turn = (index ? -1 : 1) * (1.4 + index * .3)
          const duration = 3.4 + index * .45
          gsap.set(balloon, { rotation: 0, transformOrigin: '50% 100%', willChange: 'transform' })
          const sway = gsap.timeline({ paused: true, delay: index * .3 })
            .to(balloon, { rotation: turn, duration: duration / 2, ease: 'sine.inOut' })
            .to(balloon, { rotation: -turn, duration, ease: 'sine.inOut', repeat: -1, yoyo: true })
          sways.push(sway)
        })
      })

      context.add('startCardSways', () => {
        cardSwaysStarted = true
        cards.forEach((card, index) => {
          // Capture the finished entrance instead of resetting its transform
          // or changing its pivot when the continuing motion takes over.
          const resting = {
            x: Number(gsap.getProperty(card, 'x')) || 0,
            y: Number(gsap.getProperty(card, 'y')) || 0,
            rotation: Number(gsap.getProperty(card, 'rotation')) || 0,
          }
          const turn = (index % 2 ? -1 : 1) * 1.1
          const lift = Math.min(8, card.offsetWidth * .008)
          const duration = 3.4 + index * .45
          gsap.set(card, { willChange: 'transform' })
          const sway = gsap.timeline({ paused: true, delay: index * .3 })
            .fromTo(card, resting, { x: resting.x, rotation: resting.rotation + turn,
              y: resting.y - lift, duration: duration / 2, ease: 'sine.inOut', immediateRender: false })
            .to(card, { x: resting.x, rotation: resting.rotation - turn,
              y: resting.y + lift, duration, ease: 'sine.inOut', repeat: -1, yoyo: true })
          sways.push(sway)
        })
      })

      context.add('startLetterBob', () => {
        letterBobStarted = true
        if (!letters) return
        // Continue from the completed entrance without resetting its position.
        const restingY = Number(gsap.getProperty(letters, 'y')) || 0
        const lift = Math.min(18, letters.offsetWidth * .008)
        gsap.set(letters, { willChange: 'transform' })
        const bob = gsap.timeline({ paused: true })
          .fromTo(letters, { y: restingY }, { y: restingY - lift, duration: 1.6,
            ease: 'sine.inOut', immediateRender: false })
          .to(letters, { y: restingY + lift, duration: 3.2,
            ease: 'sine.inOut', repeat: -1, yoyo: true })
        sways.push(bob)
      })

      context.add('startGrandAccents', () => {
        grandAccentsStarted = true
        confetti.forEach((piece, index) => {
          const turn = index * 37
          const duration = 7 + index % 4
          const drift = (index % 2 ? -1 : 1) * (12 + index % 5 * 4)
          const fall = Math.max(50, root.offsetWidth * .1)
          const float = gsap.timeline({ paused: true, repeat: -1, delay: (index * .27) % 3 })
            .set(piece, { x: 0, y: -15, rotation: turn, autoAlpha: 0 })
            .to(piece, { autoAlpha: .9, duration: .8 }, 0)
            .to(piece, { x: drift, y: fall, rotation: turn + 150, duration, ease: 'none' }, 0)
            .to(piece, { autoAlpha: 0, duration: 1 }, duration - 1)
          sways.push(float)
        })
        glints.forEach((glint, index) => {
          const shimmer = gsap.timeline({ paused: true, delay: index * .6 })
            .to(glint, { opacity: .25, scale: .65, duration: 1.4, ease: 'sine.inOut' })
            .to(glint, { opacity: 1, scale: 1, duration: 2.8, ease: 'sine.inOut', repeat: -1, yoyo: true })
          sways.push(shimmer)
        })
      })

      context.add('startConfettiBobs', () => {
        confettiBobsStarted = true
        confettiGroups.forEach((group, index) => {
          // Move the wrapper so mirrored artwork and the gold pieces' own
          // falling motion retain their existing transforms underneath it.
          const restingY = Number(gsap.getProperty(group, 'y')) || 0
          const lift = Math.min(18, root.offsetWidth * .005)
          gsap.set(group, { willChange: 'transform' })
          const bob = gsap.timeline({ paused: true, delay: index * .3 })
            .fromTo(group, { y: restingY }, { y: restingY - lift, duration: 1.6,
              ease: 'sine.inOut', immediateRender: false })
            .to(group, { y: restingY + lift, duration: 3.2,
              ease: 'sine.inOut', repeat: -1, yoyo: true })
          sways.push(bob)
        })
      })

      context.add('sync', () => {
        if (disposed) return
        if (!visible()) {
          sequence?.pause()
          sways.forEach((sway) => sway.pause())
          return
        }
        if (!imagesReady || !layoutReady) return
        if (!sequence && !entrance.settled) context.startEntrance()
        if (!balloonSwaysStarted) context.startSways()
        if (entrance.settled && !cardSwaysStarted) context.startCardSways()
        if (entrance.settled && !letterBobStarted) context.startLetterBob()
        if (entrance.settled && !confettiBobsStarted) context.startConfettiBobs()
        if (entrance.settled && !grandAccentsStarted) context.startGrandAccents()
        sequence?.resume()
        sways.forEach((sway) => sway.resume())
      })

      const sync = () => context.sync()
      const scheduleSync = () => {
        if (disposed || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          layoutReady = true
          sync()
        })
      }
      const finishImages = () => {
        if (disposed) return
        imagesReady = true
        clearTimeout(readinessTimeout)
        scheduleSync()
      }
      const imageFinished = () => {
        if (images.every((image) => image.complete)) finishImages()
      }
      const syncVisibility = () => {
        // A hidden tab may suspend RAF, so pause immediately on this event.
        sync()
        if (!document.hidden) scheduleSync()
      }
      playback.sync = sync
      images.forEach((image) => {
        image.addEventListener('load', imageFinished)
        image.addEventListener('error', imageFinished)
      })
      if (!imagesReady) {
        readinessTimeout = setTimeout(finishImages, 1200)
        void Promise.allSettled(images.map((image) => image.decode?.())).then(finishImages)
      }

      const sizes = new ResizeObserver(scheduleSync)
      sizes.observe(root)
      if (stage) sizes.observe(stage)
      // Observe layout and visibility, excluding the animated targets and the
      // repeating border angle so the sway cannot trigger a measurement loop.
      const signature = () => [
        stage?.style.getPropertyValue('--presentation-viewport-scale'),
        view?.style.getPropertyValue('--slide-body-fit-scale'),
        view?.style.getPropertyValue('--slide-body-fit-offset'),
        ...ancestors.map((element) => [element.className, element.hidden, element.getAttribute('aria-hidden'),
          element.style.transform, element.style.opacity, element.style.visibility].join('|')),
      ].join(';')
      let layoutKey = signature()
      const layout = new MutationObserver(() => {
        const nextKey = signature()
        if (nextKey === layoutKey) return
        layoutKey = nextKey
        scheduleSync()
      })
      ancestors.forEach((element) => layout.observe(element, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] }))
      document.addEventListener('visibilitychange', syncVisibility)
      window.addEventListener('resize', scheduleSync)
      document.fonts?.ready.then(scheduleSync)
      scheduleSync()

      return () => {
        disposed = true
        cancelAnimationFrame(frame)
        clearTimeout(readinessTimeout)
        sequence?.kill()
        sways.forEach((sway) => sway.kill())
        sizes.disconnect()
        layout.disconnect()
        images.forEach((image) => {
          image.removeEventListener('load', imageFinished)
          image.removeEventListener('error', imageFinished)
        })
        document.removeEventListener('visibilitychange', syncVisibility)
        window.removeEventListener('resize', scheduleSync)
        delete root.dataset.celebrationPhase
        if (playback.sync === sync) playback.sync = null
      }
    }, root)

    return () => motion.revert()
  }, [rootRef, identity])
}
