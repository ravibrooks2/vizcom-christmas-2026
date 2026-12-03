import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

export function useFestiveAccentMotion(rootRef, active) {
  const playbackRef = useRef({ active, animations: [] })

  // Keep phases intact while the decoration is hidden for holding or a winner.
  useLayoutEffect(() => {
    const playback = playbackRef.current
    playback.active = active
    for (const animation of playback.animations) animation.paused(!active || document.hidden)
  }, [active])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const playback = playbackRef.current
    const motion = gsap.matchMedia()

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const accents = root.querySelectorAll('.christmas-corner-accent, .christmas-corner-dot')
      const spins = Array.from(accents, (accent, index) => {
        // Different periods, directions, and phases keep the scene unhurried.
        const baseDuration = 48 + (index * 19) % 61
        const duration = accent.classList.contains('christmas-corner-accent')
          ? baseDuration * 0.3
          : baseDuration
        const phase = (0.23 + index * 0.137) % 1
        const spin = gsap.fromTo(accent, { '--accent-spin': '0deg' }, {
          '--accent-spin': `${index % 2 ? -360 : 360}deg`,
          duration,
          ease: 'none',
          repeat: -1,
          paused: true,
        })
        spin.totalTime(duration * phase)
        return spin
      })

      const bulbs = root.querySelectorAll('.christmas-light-bulb')
      const sways = Array.from(bulbs, (bulb, index) => {
        const angle = 18 + (index % 4) * 2
        const duration = (3.2 + (index * 0.37) % 1.6) / 1.3
        const phase = (0.11 + index * 0.173) % 1
        const sway = gsap.fromTo(bulb, { '--bulb-sway': `${-angle}deg` }, {
          '--bulb-sway': `${angle}deg`,
          duration,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        })
        sway.totalTime(duration * 2 * phase)
        return sway
      })
      const flags = root.querySelectorAll('.christmas-light-flag')
      const flagMotion = Array.from(flags, (flag, index) => {
        const angle = 5 + (index % 3) * 0.5
        const duration = 2.1 + (index * 0.23) % 0.7
        const phase = (0.17 + index * 0.193) % 1
        const sway = gsap.fromTo(flag, { '--flag-sway': `${-angle}deg` }, {
          '--flag-sway': `${angle}deg`,
          duration,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        })
        sway.totalTime(duration * 2 * phase)

        // Faster fabric-like flutter layers over the slower cable sway.
        const flap = 16 + (index % 3) * 2
        const twist = 7 + (index % 3)
        const flutterDuration = 1.1 + (index * 0.17) % 0.4
        const flutter = gsap.fromTo(flag, {
          '--flag-flap': `${-flap}deg`, '--flag-twist': `${twist}deg`,
        }, {
          '--flag-flap': `${flap}deg`, '--flag-twist': `${-twist}deg`,
          duration: flutterDuration,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        })
        flutter.totalTime(flutterDuration * 2 * ((phase + 0.29) % 1))
        return [sway, flutter]
      }).flat()
      playback.animations = [...spins, ...sways, ...flagMotion]

      const syncVisibility = () => {
        for (const animation of playback.animations) animation.paused(!playback.active || document.hidden)
      }
      syncVisibility()
      document.addEventListener('visibilitychange', syncVisibility)
      return () => {
        document.removeEventListener('visibilitychange', syncVisibility)
        playback.animations = []
      }
    }, root)

    return () => motion.revert()
  }, [rootRef])
}
