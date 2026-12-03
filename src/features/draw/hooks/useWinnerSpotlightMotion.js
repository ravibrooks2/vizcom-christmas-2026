import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

export const WINNER_DOCK_DURATION_SECONDS = 0.8
const DEFAULT_FRAME_EXTENSIONS = { left: 0.09, right: 0.09, top: 0.18, bottom: 0.09 }

// A nested positioned/animated ancestor can be the offsetParent of the winner.
// Add layout offsets rather than measuring the winner's current spotlight pose.
function offsetWithin(element, ancestor) {
  let x = 0
  let y = 0
  let current = element
  while (current && current !== ancestor) {
    x += current.offsetLeft
    y += current.offsetTop
    const parent = current.offsetParent
    if (parent) {
      x += parent.clientLeft
      y += parent.clientTop
    }
    current = parent
  }
  return current === ancestor ? { x, y } : null
}

function frameExtension(style, edge) {
  const raw = style.getPropertyValue(`--winner-frame-${edge}`).trim()
  const number = Number(raw)
  return raw && Number.isFinite(number) && number >= 0 ? number : DEFAULT_FRAME_EXTENSIONS[edge]
}

function framedBounds(card, slide) {
  const width = card.offsetWidth
  const height = card.offsetHeight
  const ornaments = Array.from(card.querySelectorAll('.winner-photo-border'))
    .map((element) => ({ element, offset: offsetWithin(element, card) }))
    .filter(({ element, offset }) => offset && element.offsetWidth && element.offsetHeight)
  if (ornaments.length) {
    return {
      left: Math.min(0, ...ornaments.map(({ offset }) => offset.x)),
      top: Math.min(0, ...ornaments.map(({ offset }) => offset.y)),
      right: Math.max(width, ...ornaments.map(({ element, offset }) => offset.x + element.offsetWidth)),
      bottom: Math.max(height, ...ornaments.map(({ element, offset }) => offset.y + element.offsetHeight)),
    }
  }

  const style = getComputedStyle(slide)
  const caption = card.querySelector('.candidate-caption')
  const captionOffset = caption && offsetWithin(caption, card)
  // Preserve the existing portrait framing, reserving extra room if a long
  // contestant name wraps above it. Confirmed winner ornaments are unchanged.
  return {
    left: Math.min(-width * frameExtension(style, 'left'), captionOffset?.x ?? 0),
    top: Math.min(-width * frameExtension(style, 'top'), captionOffset?.y ?? 0),
    right: Math.max(width * (1 + frameExtension(style, 'right')),
      captionOffset ? captionOffset.x + caption.offsetWidth : width),
    bottom: Math.max(height + width * frameExtension(style, 'bottom'),
      captionOffset ? captionOffset.y + caption.offsetHeight : height),
  }
}

function spotlightPose(card, slide) {
  const bounds = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  const cardBounds = card.getBoundingClientRect()
  const currentScale = Number(gsap.getProperty(card, 'scaleX')) || 1
  const scale = cardBounds.width / card.offsetWidth / currentScale
  if (!Number.isFinite(scale) || scale <= 0 || !card.offsetWidth || !card.offsetHeight) return null

  // The spotlight hides surrounding copy without changing its docking layout.
  // Fit the complete portrait and flourishes to the viewport, not those rows.
  const padding = Math.max(8, Math.min(bounds.width, bounds.height) * 0.015)
  const top = bounds.top + padding
  const bottom = bounds.height - padding
  const availableHeight = Math.max(1, bottom - top)
  const frame = framedBounds(card, slide)
  const enlargement = Math.min(
    (bounds.width - padding * 2) / ((frame.right - frame.left) * scale),
    availableHeight / ((frame.bottom - frame.top) * scale))
  const originX = card.offsetWidth / 2
  const originY = card.offsetHeight / 2

  return {
    // Measure the live card so late canvas fitting and ancestor reveal transforms
    // cannot leave the portrait anchored to an earlier layout.
    x: Number(gsap.getProperty(card, 'x')) + (bounds.width / 2 - cardBounds.left - cardBounds.width / 2) / scale -
      enlargement * ((frame.left + frame.right) / 2 - originX),
    y: Number(gsap.getProperty(card, 'y')) + (top + availableHeight / 2 - cardBounds.top - cardBounds.height / 2) / scale -
      enlargement * ((frame.top + frame.bottom) / 2 - originY),
    scale: enlargement,
  }
}

/** Present a fresh winner at centre, then dock without touching reveal motion. */
export function useWinnerSpotlightMotion(stageRef, { slideId, spotlight, transition, holding, onReady }) {
  const playbackRef = useRef({ spotlight, transition, holding, onReady, sync: null })

  useLayoutEffect(() => {
    const playback = playbackRef.current
    Object.assign(playback, { spotlight, transition, holding, onReady })
    playback.sync?.()
  })

  useLayoutEffect(() => {
    const stage = stageRef.current
    const slide = stage?.querySelector('.view.active')
    const content = slide?.querySelector('.slide-content')
    const card = content?.querySelector('.winner-card-placement')
    const prize = content?.querySelector('.prize-card-placement')
    if (!card) return

    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let animation
      let mode
      let pending
      let poseKey
      let disposed = false
      let dockCompleted = false
      let readyDelivered = false

      function deliverReady() {
        if (disposed || readyDelivered || !dockCompleted || mode !== 'docking' ||
          pending !== playback.transition || playback.holding || stage.hidden || document.hidden ||
          typeof playback.onReady !== 'function') return
        readyDelivered = true
        playback.onReady?.()
      }

      function setPrizeVisibility(visible) {
        if (!prize) return
        // The prize hook owns this wrapper's transforms; only visibility is ours.
        gsap.killTweensOf(prize, 'opacity,visibility')
        gsap.set(prize, { autoAlpha: visible ? 1 : 0 })
      }

      context.add('sync', () => {
        if (disposed) return
        const nextMode = playback.transition ? 'docking' : playback.spotlight ? 'spotlight' : 'default'
        const changed = nextMode !== mode || pending !== playback.transition
        if (changed) {
          animation?.kill()
          animation = null
          poseKey = null
          mode = nextMode
          pending = playback.transition
          dockCompleted = false
          readyDelivered = false
        }

        if (playback.holding || stage.hidden || document.hidden) {
          animation?.pause()
          return
        }

        if (mode === 'spotlight') {
          if (changed || poseKey === null) setPrizeVisibility(false)
          const pose = spotlightPose(card, slide)
          const key = pose && JSON.stringify(pose)
          if (pose && key !== poseKey) {
            poseKey = key
            // Place the frame before the separately delayed photo fades in.
            gsap.set(card, { ...pose, '--winner-ribbon-scale': pose.scale })
          }
        } else if (mode === 'docking') {
          if (!animation) {
            const token = pending
            const duration = context.conditions.reduce ? 0 : WINNER_DOCK_DURATION_SECONDS
            animation = gsap.timeline({
              paused: true,
              onComplete: () => {
                if (mode !== 'docking' || pending !== token || playback.transition !== token) return
                dockCompleted = true
                deliverReady()
              },
            })
            animation.to(card, { x: 0, y: 0, scale: 1, '--winner-ribbon-scale': 1,
              duration, ease: 'power3.inOut', overwrite: true }, 0)
            if (prize) animation.to(prize, { autoAlpha: 1, duration, ease: 'power1.out', overwrite: 'auto' }, 0)
            animation.play(0)
          }
          // A completion arriving as the page hides is delivered after resume.
          deliverReady()
        } else if (poseKey !== 'default') {
          gsap.set(card, { x: 0, y: 0, scale: 1, '--winner-ribbon-scale': 1 })
          setPrizeVisibility(true)
          poseKey = 'default'
        }
        animation?.resume()
      })

      const sync = () => context.sync()
      playback.sync = sync
      context.sync()
      let frame = 0
      const scheduleSync = () => {
        if (disposed || frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          sync()
        })
      }
      scheduleSync()
      // Layout can update the canvas transform after this hook's observer runs.
      // Measure on the next frame, after every observer has finished its writes.
      const observer = new ResizeObserver(scheduleSync)
      observer.observe(stage)
      observer.observe(content)
      observer.observe(card)
      const ancestors = [stage, slide, content, card.parentElement]
      const layoutSignature = () => [
        stage.style.getPropertyValue('--presentation-viewport-scale'),
        slide.style.getPropertyValue('--slide-fit-scale'),
        slide.style.getPropertyValue('--slide-fit-offset'),
        ...ancestors.map((element) => `${element.className}|${element.style.transform}`),
      ].join(';')
      let layoutKey = layoutSignature()
      const layoutChanges = new MutationObserver(() => {
        const nextKey = layoutSignature()
        // The repeating border angle also changes slide.style; it needs no layout.
        if (nextKey === layoutKey) return
        layoutKey = nextKey
        scheduleSync()
      })
      for (const element of ancestors) {
        layoutChanges.observe(element, { attributes: true, attributeFilter: ['style', 'class'] })
      }
      slide.addEventListener('scroll', scheduleSync, { passive: true })
      document.addEventListener('visibilitychange', sync)
      window.addEventListener('resize', scheduleSync)
      document.fonts?.ready.then(scheduleSync)

      return () => {
        disposed = true
        animation?.kill()
        cancelAnimationFrame(frame)
        observer.disconnect()
        layoutChanges.disconnect()
        slide.removeEventListener('scroll', scheduleSync)
        document.removeEventListener('visibilitychange', sync)
        window.removeEventListener('resize', scheduleSync)
        if (playback.sync === sync) playback.sync = null
      }
    }, slide)

    return () => motion.revert()
  }, [stageRef, slideId])
}
