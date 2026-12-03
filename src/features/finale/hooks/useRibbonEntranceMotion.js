import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { getRibbonIntroPose } from '../model/ribbonEntrance.js'

/** Centre and introduce the ribbon, then release the slide's existing content. */
export function useRibbonEntranceMotion(stageRef, { slideId, holding }) {
  const playbackRef = useRef({ holding, sync: null })

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const stage = stageRef.current
    const content = stage?.querySelector('.view.active [data-ribbon-entrance]')
    const header = content?.querySelector('[data-slide-fixed-header]')
    const ribbon = header?.querySelector('.opening-slide-ribbon')
    const body = content?.querySelector('[data-ribbon-body]')
    if (!ribbon || !body) return
    // Header subtitles keep their layout space, but appear with the slide body.
    const fadeTargets = [body, ...header.querySelectorAll('.opening-slide-subtitle')]
    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    let completed = false

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let frame = 0
      let decodeTimeout
      let disposed = false
      let sequence
      let pose
      let imagesReady = false
      const progress = { value: 0 }
      const appearance = { ribbon: 0, body: 0 }
      const existingBodyMotion = content.dataset.ribbonRest === 'existing'

      const releaseBody = () => {
        content.dataset.ribbonPhase = 'body'
        // Gallery motion waits on this signal, so its stagger starts here.
        if (existingBodyMotion) {
          appearance.body = 1
          context.render()
        }
        content.dataset.ribbonReady = 'true'
      }
      const finish = () => {
        completed = true
        content.dataset.ribbonPhase = 'ready'
        content.dataset.ribbonReady = 'true'
        gsap.set(ribbon, { autoAlpha: 1, x: 0, y: 0, scale: 1, clearProps: 'willChange' })
        gsap.set(fadeTargets, { autoAlpha: 1, clearProps: 'willChange' })
      }

      if (context.conditions.reduce || completed) {
        finish()
        return () => {
          content.dataset.ribbonReady = 'false'
          delete content.dataset.ribbonPhase
        }
      }

      gsap.set([ribbon, ...fadeTargets], { autoAlpha: 0 })
      content.dataset.ribbonReady = 'false'
      content.dataset.ribbonPhase = 'waiting'

      context.add('render', () => {
        if (!pose || disposed) return
        const remaining = 1 - progress.value
        gsap.set(ribbon, {
          x: pose.x * remaining,
          y: pose.y * remaining,
          scale: 1 + (pose.scale - 1) * remaining,
          transformOrigin: '50% 50%',
          autoAlpha: appearance.ribbon,
        })
        // Body fitting owns the outer wrapper's transform; only fade its child.
        gsap.set(fadeTargets, { autoAlpha: appearance.body })
      })
      const render = () => context.render()

      context.add('start', () => {
        if (disposed || sequence || !pose || !imagesReady || playback.holding || document.hidden) return
        gsap.set(ribbon, { willChange: 'transform, opacity' })
        gsap.set(fadeTargets, { willChange: 'opacity' })
        sequence = gsap.timeline({ paused: true, onComplete: finish })
          .to(appearance, { ribbon: 1, duration: 0.65, ease: 'power2.out', onUpdate: render,
            onStart: () => { content.dataset.ribbonPhase = 'fading' },
            onComplete: () => { content.dataset.ribbonPhase = 'centred' } })
          .to(progress, { value: 1, duration: 0.85, ease: 'power3.inOut', onUpdate: render,
            onStart: () => { content.dataset.ribbonPhase = 'docking' },
            onComplete: releaseBody }, '+=0.35')
        if (!existingBodyMotion) {
          sequence.to(appearance, { body: 1, duration: 0.65, ease: 'power2.out', onUpdate: render })
        }
        sequence.play()
      })

      const sync = () => {
        if (disposed) return
        if (playback.holding || document.hidden || stage.hidden) {
          sequence?.pause()
          return
        }
        if (completed) return
        if (sequence) sequence.resume()
        else context.start()
      }
      const measure = () => {
        frame = 0
        if (disposed || playback.holding || document.hidden || stage.hidden) return
        // This reference is never animated, so resize cannot compound a pose.
        pose = getRibbonIntroPose(ribbon, header)
        render()
        sync()
      }
      const scheduleMeasure = () => {
        if (!disposed && !frame) frame = requestAnimationFrame(measure)
      }
      const syncPlayback = () => {
        if (playback.holding || document.hidden || stage.hidden) sync()
        else scheduleMeasure()
      }
      playback.sync = syncPlayback

      const finishDecode = () => {
        if (disposed || imagesReady) return
        imagesReady = true
        clearTimeout(decodeTimeout)
        sync()
      }
      const images = Array.from(content.querySelectorAll('img'))
      if (images.every((image) => image.complete)) finishDecode()
      else {
        decodeTimeout = setTimeout(finishDecode, 1200)
        void Promise.allSettled(images.map((image) => Promise.resolve().then(() => image.decode?.())))
          .then(finishDecode)
      }
      scheduleMeasure()
      const observer = new ResizeObserver(scheduleMeasure)
      observer.observe(stage)
      observer.observe(header)
      window.addEventListener('resize', scheduleMeasure)
      document.addEventListener('visibilitychange', syncPlayback)
      document.fonts?.ready.then(scheduleMeasure)

      return () => {
        disposed = true
        cancelAnimationFrame(frame)
        clearTimeout(decodeTimeout)
        sequence?.kill()
        observer.disconnect()
        window.removeEventListener('resize', scheduleMeasure)
        document.removeEventListener('visibilitychange', syncPlayback)
        content.dataset.ribbonReady = 'false'
        delete content.dataset.ribbonPhase
        if (playback.sync === syncPlayback) playback.sync = null
      }
    }, content)

    return () => motion.revert()
  }, [stageRef, slideId])
}
