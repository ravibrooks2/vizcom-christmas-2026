import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { PrizeImage } from './PrizeImage.jsx'
import { WinnerPhotoFrame } from './WinnerPhotoFrame.jsx'
import { GRAND_PRIZE_BORDER_ROTATION_SECONDS, PRIZE_BORDER_ROTATION_SECONDS } from '../features/draw/hooks/slideMotionTiming.js'

const closeKeys = new Set(['Escape', 'Enter', ' ', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', 'Home', 'End'])

/** Inspect artwork in the top layer without changing the draw or reveal beat. */
export function ImageSpotlight({ image, onClose }) {
  const dialogRef = useRef(null)
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const isWinner = image.kind === 'winner'
  const isGrandPrize = !isWinner && image.prize.isGrand

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const panel = panelRef.current
    dialog.showModal()
    const motion = gsap.matchMedia()

    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      let closing = false
      const duration = context.conditions.reduce ? 0 : 0.5
      const sourcePose = () => {
        const bounds = image.source.getBoundingClientRect()
        const dialogBounds = dialog.getBoundingClientRect()
        // Relative layout offsets centre the full asymmetric decoration frame.
        // offsetLeft/Top exclude GSAP's transform, including during dismissal.
        const targetX = dialogBounds.left + dialog.clientLeft + panel.offsetLeft + panel.offsetWidth / 2
        const targetY = dialogBounds.top + dialog.clientTop + panel.offsetTop + panel.offsetHeight / 2
        return {
          x: bounds.left + bounds.width / 2 - targetX,
          y: bounds.top + bounds.height / 2 - targetY,
          scale: bounds.width / panel.offsetWidth || 1,
        }
      }
      const entrance = gsap.fromTo(panel, sourcePose(), {
        x: 0, y: 0, scale: 1, duration, ease: 'power3.inOut',
      })
      gsap.fromTo(dialog, { backgroundColor: 'rgba(0, 0, 0, 0)' }, {
        backgroundColor: 'rgba(0, 0, 0, 0.82)', duration,
      })
      const angleProperty = isGrandPrize ? '--grand-prize-border-angle' : '--prize-border-angle'
      const angle = parseFloat(getComputedStyle(image.source).getPropertyValue(angleProperty)) || 0
      gsap.set(panel, { [angleProperty]: `${angle}deg` })
      const spin = context.conditions.reduce ? null : gsap.to(panel, {
        [angleProperty]: `${angle + 360}deg`,
        duration: isGrandPrize ? GRAND_PRIZE_BORDER_ROTATION_SECONDS : PRIZE_BORDER_ROTATION_SECONDS,
        ease: 'none', repeat: -1,
      })

      context.add('close', () => {
        if (closing) return
        closing = true
        entrance.kill()
        if (document.hidden || context.conditions.reduce) {
          onClose()
          return
        }
        gsap.timeline({ onComplete: onClose })
          .to(panel, { ...sourcePose(), duration, ease: 'power3.inOut' }, 0)
          .to(dialog, { backgroundColor: 'rgba(0, 0, 0, 0)', duration }, 0)
      })
      const close = () => context.close()
      closeRef.current = close
      const syncVisibility = () => {
        // Once dismissal is requested, hiding the tab should not leave it open.
        if (document.hidden && closing) {
          onClose()
          return
        }
        entrance.paused(document.hidden)
        spin?.paused(document.hidden)
      }
      const resize = () => {
        if (closing) return
        entrance.kill()
        gsap.set(panel, { x: 0, y: 0, scale: 1 })
      }
      document.addEventListener('visibilitychange', syncVisibility)
      window.addEventListener('resize', resize)
      syncVisibility()
      return () => {
        document.removeEventListener('visibilitychange', syncVisibility)
        window.removeEventListener('resize', resize)
        if (closeRef.current === close) closeRef.current = null
      }
    }, dialog)

    return () => {
      motion.revert()
      dialog.close()
    }
  }, [image, onClose, isGrandPrize])

  const close = () => closeRef.current?.()
  return <dialog ref={dialogRef}
    className={`image-spotlight${isWinner ? ' image-spotlight--winner' : ''}${isGrandPrize ? ' image-spotlight--grand' : ''}`}
    aria-label={isWinner ? 'Enlarged winner image' : `Enlarged ${image.prize.name} image`}
    onCancel={(event) => { event.preventDefault(); close() }}
    onClick={close}
    onKeyDown={(event) => {
      // The presentation has document-level shortcuts, including winner entry.
      event.stopPropagation()
      if (closeKeys.has(event.key)) {
        event.preventDefault()
        close()
      }
    }}>
    <figure ref={panelRef}
      className={`image-spotlight-frame ${isWinner ? 'winner-photo-frame' : 'prize-card-image'}${isGrandPrize ? ' grand-prize-frame' : ''}`}>
      {isWinner ? <WinnerPhotoFrame number={image.number} /> : <PrizeImage prize={image.prize} />}
      <button type="button" className="image-spotlight-return" aria-label="Return image to its panel" />
    </figure>
  </dialog>
}
