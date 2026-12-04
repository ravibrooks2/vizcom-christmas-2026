const DEFAULT_TIMEOUT_MS = 30_000

function loadImage(source, { imageFactory, timeoutMs }) {
  return new Promise((resolve) => {
    let image
    let settled = false
    let decoding = false
    const finish = (loaded) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      if (image) {
        image.onload = null
        image.onerror = null
      }
      resolve(loaded ? image : null)
    }
    // The deadline includes decoding: an interrupted request or decoder cannot
    // leave the presentation behind its loading screen forever.
    const timeout = setTimeout(() => finish(false), timeoutMs)
    const onLoad = async () => {
      if (settled || decoding) return
      decoding = true
      if (image.naturalWidth === 0) {
        finish(false)
        return
      }
      try {
        if (typeof image.decode === 'function') await image.decode()
        finish(true)
      } catch {
        // Some browsers reject decode() for otherwise usable loaded SVGs.
        finish(image.naturalWidth > 0)
      }
    }
    try {
      image = imageFactory()
      image.decoding = 'async'
      image.onload = onLoad
      image.onerror = () => finish(false)
      // Attach listeners before assigning src, including for a cached image.
      image.src = source
      if (image.complete) {
        if (image.naturalWidth > 0) void onLoad()
        else if (image.naturalWidth === 0) finish(false)
      }
    } catch {
      finish(false)
    }
  })
}

/** Load and decode each distinct source with a bounded number of requests. */
export async function preloadImages(sources, {
  onProgress,
  concurrency = 4,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  imageFactory = () => new Image(),
} = {}) {
  const uniqueSources = [...new Set(sources)].filter((source) => typeof source === 'string' && source.length > 0)
  const results = new Array(uniqueSources.length)
  const workerCount = Number.isFinite(concurrency) ? Math.max(1, Math.floor(concurrency)) : 4
  const deadline = Number.isFinite(timeoutMs) ? Math.max(1, timeoutMs) : DEFAULT_TIMEOUT_MS
  let nextIndex = 0
  let completed = 0
  let failed = 0
  const report = () => onProgress?.({ completed, total: uniqueSources.length, failed })
  report()

  const worker = async () => {
    while (nextIndex < uniqueSources.length) {
      const index = nextIndex++
      const image = await loadImage(uniqueSources[index], { imageFactory, timeoutMs: deadline })
      results[index] = image
      completed += 1
      if (!image) failed += 1
      report()
    }
  }
  await Promise.all(Array.from({ length: Math.min(workerCount, uniqueSources.length) }, worker))
  return {
    images: results.filter(Boolean),
    failedSources: uniqueSources.filter((_, index) => !results[index]),
  }
}
