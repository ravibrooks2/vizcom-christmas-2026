import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

const SPARK_COUNT = 112
const ACTIVE_SECONDS = [1.3, 1.8]
const CYCLE_SECONDS = [2, 2.5]

function fraction(seed) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return value - Math.floor(value)
}

const sparks = Array.from({ length: SPARK_COUNT }, (_, index) => ({
  angle: index * 360 / SPARK_COUNT + (fraction(index + 1) - 0.5) * 4,
  duration: ACTIVE_SECONDS[0] + fraction(index + 11) * (ACTIVE_SECONDS[1] - ACTIVE_SECONDS[0]),
  cycle: CYCLE_SECONDS[0] + fraction(index + 23) * (CYCLE_SECONDS[1] - CYCLE_SECONDS[0]),
  phase: fraction(index + 37),
  distance: 1.05 + fraction(index + 51) * 0.3,
  opacity: 0.32 + fraction(index + 67) * 0.36,
  length: 10 + fraction(index + 79) * 8,
  thickness: 0.25 + fraction(index + 97) * 0.2,
  color: index % 3 === 0 ? '#ffe0a0' : '#fff8e9',
}))

/** Continuous decorative rays from one fixed point, with no moving emitter. */
export function WinnerSparks({ active }) {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!active || !root) return
    const motion = gsap.matchMedia()

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const rays = Array.from(root.querySelectorAll('.winner-spark'))
      let scene
      let timelines = []
      let resizeTimer

      function syncVisibility() {
        for (const timeline of timelines) timeline.paused(document.hidden)
      }

      function buildScene() {
        scene?.revert()
        timelines = []
        const halfWidth = Math.max(1, root.clientWidth / 2)
        const halfHeight = Math.max(1, root.clientHeight / 2)
        const start = Math.min(halfWidth, halfHeight) * 0.05

        scene = gsap.context(() => {
          rays.forEach((ray, index) => {
            const spark = sparks[index]
            const radians = spark.angle * Math.PI / 180
            // Reach the actual screen edge in every direction, even on wide
            // displays, then carry the streak just beyond it before repeating.
            const edgeDistance = Math.min(
              halfWidth / Math.max(0.001, Math.abs(Math.cos(radians))),
              halfHeight / Math.max(0.001, Math.abs(Math.sin(radians))),
            )
            const end = edgeDistance * spark.distance
            gsap.set(ray, {
              x: Math.cos(radians) * start,
              y: Math.sin(radians) * start,
              rotation: spark.angle,
              scaleX: 0.3,
              opacity: 0,
            })

            const timeline = gsap.timeline({ repeat: -1, repeatDelay: spark.cycle - spark.duration })
              .to(ray, {
                x: Math.cos(radians) * end,
                y: Math.sin(radians) * end,
                scaleX: 1,
                duration: spark.duration,
                ease: 'power1.out',
              }, 0)
              .to(ray, {
                opacity: spark.opacity,
                duration: spark.duration * 0.15,
                ease: 'sine.out',
              }, 0)
              .to(ray, {
                opacity: 0,
                duration: spark.duration * 0.55,
                ease: 'power1.in',
              }, spark.duration * 0.45)

            // Start at varied phases so the effect remains a stream, not a burst.
            timeline.totalTime(spark.phase * spark.cycle)
            timelines.push(timeline)
          })
        }, root)
        syncVisibility()
      }

      function handleResize() {
        clearTimeout(resizeTimer)
        resizeTimer = setTimeout(buildScene, 120)
      }

      buildScene()
      document.addEventListener('visibilitychange', syncVisibility)
      window.addEventListener('resize', handleResize)

      return () => {
        clearTimeout(resizeTimer)
        document.removeEventListener('visibilitychange', syncVisibility)
        window.removeEventListener('resize', handleResize)
        scene?.revert()
        timelines = []
      }
    }, root)

    return () => motion.revert()
  }, [active])

  return <div ref={rootRef} className="winner-sparks" aria-hidden="true" hidden={!active}>
    <div className="winner-sparks-emitter">
      {sparks.map((spark, index) => <span key={index} className="winner-spark" style={{
        '--spark-length': `${spark.length}vmin`,
        '--spark-thickness': `${spark.thickness}vmin`,
        '--spark-color': spark.color,
      }} />)}
    </div>
  </div>
}
