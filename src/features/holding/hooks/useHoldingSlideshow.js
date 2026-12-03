import { useEffect, useState } from 'react'
import { holdingPhotos } from '../../../data/photos.js'

const PHOTO_DURATION = 6500

function shuffled(sources) {
  const result = [...sources]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[otherIndex]] = [result[otherIndex], result[index]]
  }
  return result
}

/** Preloads images before crossfading; pauses timers for hidden tabs and reduced motion. */
export function useHoldingSlideshow(mode) {
  const [frame, setFrame] = useState({ layers: [null, null], current: 0, status: '' })

  useEffect(() => {
    if (mode !== 'photos') return undefined

    const sources = shuffled(holdingPhotos)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let cancelled = false
    let loadVersion = 0
    let timer
    let statusTimer
    let photoIndex = -1
    let currentLayer = 0
    let layers = [null, null]

    function schedule() {
      window.clearTimeout(timer)
      if (!cancelled && !document.hidden && !motion.matches && sources.length > 1) {
        timer = window.setTimeout(advance, PHOTO_DURATION)
      }
    }

    async function advance() {
      const version = ++loadVersion
      // Keep image loading and state updates outside the effect's synchronous setup.
      await Promise.resolve()
      for (let attempt = 1; attempt <= sources.length; attempt += 1) {
        const nextIndex = (photoIndex + attempt) % sources.length
        const image = new Image()
        image.src = sources[nextIndex]
        try {
          await image.decode()
        } catch {
          if (cancelled || version !== loadVersion) return
          continue
        }
        if (cancelled || version !== loadVersion) return

        if (nextIndex !== photoIndex) {
          currentLayer = photoIndex < 0 ? 0 : 1 - currentLayer
          layers = [...layers]
          layers[currentLayer] = sources[nextIndex]
          photoIndex = nextIndex
          setFrame({ layers, current: currentLayer, status: '' })
        }
        schedule()
        return
      }

      if (cancelled || version !== loadVersion) return
      setFrame({ layers, current: currentLayer, status: "These images couldn't be loaded." })
      statusTimer = window.setTimeout(() => {
        if (!cancelled) setFrame((previous) => ({ ...previous, status: '' }))
      }, 3500)
    }

    function sync() {
      window.clearTimeout(timer)
      loadVersion += 1
      if (document.hidden) return
      if (photoIndex < 0) void advance()
      else schedule()
    }

    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    sync()

    return () => {
      cancelled = true
      loadVersion += 1
      window.clearTimeout(timer)
      window.clearTimeout(statusTimer)
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
    }
  }, [mode])

  return frame
}
