import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

const mascotUrl = `${import.meta.env.BASE_URL}illustrations/ai-competition/ai-av-award-mascot.png`
const signalHeights = [28, 58, 82, 100, 72, 44, 20]

/** A manually advanced award moment; the background and mascot stay separate. */
export function AiCompetitionWinnerSlide({ slide, holding = false }) {
  const rootRef = useRef(null)
  const playbackRef = useRef({ holding, sync: null })

  useLayoutEffect(() => {
    playbackRef.current.holding = holding
    playbackRef.current.sync?.()
  }, [holding])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const playback = playbackRef.current
    const motion = gsap.matchMedia()
    motion.add({
      reduce: '(prefers-reduced-motion: reduce)',
      animate: '(prefers-reduced-motion: no-preference)',
    }, (context) => {
      const title = root.querySelector('.ai-award-heading')
      const mascot = root.querySelector('.ai-award-artwork')
      const caption = root.querySelector('.ai-award-caption')
      const bars = root.querySelectorAll('.ai-award-signal-bar')
      const sparks = root.querySelectorAll('.ai-award-node')
      let entrance

      if (context.conditions.reduce) {
        gsap.set([title, mascot, caption, ...bars], { autoAlpha: 1, y: 0, scale: 1 })
        gsap.set(sparks, { autoAlpha: 0 })
      } else {
        gsap.set(sparks, { autoAlpha: 0, scale: 0.3 })
        entrance = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
          .from(title, { autoAlpha: 0, y: 32, duration: 0.65 }, 0)
          .from(mascot, { autoAlpha: 0, y: 64, scale: 0.94, duration: 0.9 }, 0.16)
          .from(caption, { autoAlpha: 0, y: 20, duration: 0.6 }, 0.5)
          .from(bars, { autoAlpha: 0, scaleY: 0.12, duration: 0.55, stagger: 0.025 }, 0.4)
          .to(sparks, { autoAlpha: 0.85, scale: 1, duration: 0.25, stagger: 0.07 }, 0.5)
          .to(sparks, { autoAlpha: 0, scale: 1.8, duration: 0.4, stagger: 0.06 }, 0.88)
      }

      const sync = () => entrance?.paused(Boolean(playback.holding || document.hidden))
      playback.sync = sync
      document.addEventListener('visibilitychange', sync)
      sync()
      return () => {
        document.removeEventListener('visibilitychange', sync)
        entrance?.kill()
        if (playback.sync === sync) playback.sync = null
      }
    }, root)
    return () => motion.revert()
  }, [slide.id])

  return <div ref={rootRef} className="slide-content ai-award-content">
    <h2 id={`${slide.id}-heading`} className="ai-award-heading">AI Competition Winner</h2>
    <div className="ai-award-scene">
      {['left', 'right'].map((side) => <div key={side} className={`ai-award-signal ai-award-signal--${side}`} aria-hidden="true">
        {signalHeights.map((height, index) => <span key={index} className="ai-award-signal-bar"
          style={{ '--ai-signal-height': `${height}%` }} />)}
      </div>)}
      <figure className="ai-award-artwork">
        <img src={mascotUrl} width={1181} height={1331} draggable={false} decoding="async"
          alt="A friendly gold and emerald robot wearing production headphones raises a neural-chip trophy and holds a microphone." />
      </figure>
      <span className="ai-award-node ai-award-node--one" aria-hidden="true" />
      <span className="ai-award-node ai-award-node--two" aria-hidden="true" />
      <span className="ai-award-node ai-award-node--three" aria-hidden="true" />
    </div>
    <p className="ai-award-caption">A little artificial intelligence. A lot of human creativity.</p>
  </div>
}
