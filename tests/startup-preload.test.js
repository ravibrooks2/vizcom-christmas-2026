import test from 'node:test'
import assert from 'node:assert/strict'
import { preloadImages } from '../src/features/startup/model/preloadAssets.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))
const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function controlledImages({ decode } = {}) {
  const images = []
  const imageFactory = () => {
    const image = {
      complete: false,
      naturalWidth: 0,
      decode: () => decode?.(image) ?? Promise.resolve(),
      load() {
        this.complete = true
        this.naturalWidth = 640
        this.onload?.()
      },
      fail() {
        this.complete = true
        this.onerror?.()
      },
    }
    images.push(image)
    return image
  }
  return { images, imageFactory }
}

test('preloading waits for decoding and reports actual settled progress', async () => {
  const decoded = deferred()
  const { images, imageFactory } = controlledImages({ decode: () => decoded.promise })
  const progress = []
  let finished = false
  const pending = preloadImages(['opening.png'], { imageFactory, onProgress: (value) => progress.push(value) })
    .then((result) => { finished = true; return result })
  images[0].load()
  await flush()
  assert.equal(finished, false)
  assert.deepEqual(progress, [{ completed: 0, total: 1, failed: 0 }])
  decoded.resolve()
  const result = await pending
  assert.deepEqual(result, { images, failedSources: [] })
  assert.deepEqual(progress.at(-1), { completed: 1, total: 1, failed: 0 })
  assert.equal(images[0].onload, null)
  assert.equal(images[0].onerror, null)
})

test('preloading deduplicates sources and retains images in source order', async () => {
  const { images, imageFactory } = controlledImages()
  const pending = preloadImages(['a.png', 'b.png', 'a.png', '', null], { imageFactory })
  assert.equal(images.length, 2)
  images[1].load()
  images[0].load()
  const result = await pending
  assert.deepEqual(result.images.map((image) => image.src), ['a.png', 'b.png'])
  assert.deepEqual(result.failedSources, [])
})

test('failed requests are reported while other images finish normally', async () => {
  const { images, imageFactory } = controlledImages()
  const progress = []
  const pending = preloadImages(['missing.png', 'ready.png'], { imageFactory, onProgress: (value) => progress.push(value) })
  images[0].fail()
  images[1].load()
  const result = await pending
  assert.deepEqual(result.images, [images[1]])
  assert.deepEqual(result.failedSources, ['missing.png'])
  assert.deepEqual(progress.at(-1), { completed: 2, total: 2, failed: 1 })
})

test('stalled requests and stalled decoders reach the deadline', async () => {
  const { images, imageFactory } = controlledImages({ decode: () => new Promise(() => {}) })
  const pending = preloadImages(['stalled-request.png', 'stalled-decoder.png'], { imageFactory, timeoutMs: 15 })
  images[1].load()
  assert.deepEqual(await pending, {
    images: [],
    failedSources: ['stalled-request.png', 'stalled-decoder.png'],
  })
  assert.equal(images[0].onload, null)
  assert.equal(images[1].onerror, null)
})

test('a decode rejection accepts an already loaded image with usable dimensions', async () => {
  const { images, imageFactory } = controlledImages({ decode: () => Promise.reject(new Error('SVG decoder unavailable')) })
  const pending = preloadImages(['decodable-by-renderer.svg'], { imageFactory })
  images[0].load()
  assert.deepEqual(await pending, { images, failedSources: [] })
})

test('preloading bounds in-flight requests and decoding by concurrency', async () => {
  const { images, imageFactory } = controlledImages()
  const pending = preloadImages(['1.png', '2.png', '3.png', '4.png', '5.png'], { imageFactory, concurrency: 2 })
  assert.equal(images.length, 2)
  images[1].load()
  await flush()
  assert.equal(images.length, 3)
  images[2].load()
  await flush()
  assert.equal(images.length, 4)
  images[0].load()
  await flush()
  assert.equal(images.length, 5)
  images[3].load()
  images[4].load()
  assert.equal((await pending).images.length, 5)
})

test('handlers are installed before src can trigger a synchronous cached load', async () => {
  const image = {
    complete: false,
    naturalWidth: 0,
    set src(source) {
      this.source = source
      this.complete = true
      this.naturalWidth = 32
      this.onload()
    },
    decode: () => Promise.resolve(),
  }
  const result = await preloadImages(['cached.svg'], { imageFactory: () => image })
  assert.deepEqual(result, { images: [image], failedSources: [] })
})

test('empty lists and image construction failures settle predictably', async () => {
  const progress = []
  const imageFactory = () => { throw new Error('Image unavailable') }
  assert.deepEqual(await preloadImages([], { imageFactory, onProgress: (value) => progress.push(value) }), { images: [], failedSources: [] })
  assert.deepEqual(progress, [{ completed: 0, total: 0, failed: 0 }])
  assert.deepEqual(await preloadImages(['a.png'], { imageFactory }), { images: [], failedSources: ['a.png'] })
})
