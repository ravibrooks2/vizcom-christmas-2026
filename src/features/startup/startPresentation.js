import { withStartupDeadline } from './model/startupDeadline.js'

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

function withDeadline(promise, timeoutMs) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs)
    Promise.resolve(promise).catch(() => {}).finally(() => {
      clearTimeout(timer)
      resolve()
    })
  })
}

async function waitForFonts() {
  if (!document.fonts) return
  const stylesheet = document.getElementById('presentation-fonts')
  if (stylesheet && !stylesheet.sheet) {
    await withDeadline(new Promise((resolve) => {
      stylesheet.addEventListener('load', resolve, { once: true })
      stylesheet.addEventListener('error', resolve, { once: true })
    }), 10000)
  }
  // Explicitly load faces used by later slides, before those slides are mounted.
  await withDeadline(Promise.allSettled([
    ...[400, 500, 600].map((weight) => document.fonts.load(`${weight} 16px Inter`)),
    ...[400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 16px "Space Grotesk"`)),
    ...[400, 500].map((weight) => document.fonts.load(`${weight} 16px "JetBrains Mono"`)),
    document.fonts.load('400 16px "Pinyon Script"'),
    document.fonts.ready,
  ]), 15000)
}

export async function startPresentation({ gsap, preloadImages, mount }) {
  const loader = document.getElementById('startup-loader')
  const progress = document.getElementById('startup-progress')
  const fill = document.getElementById('startup-progress-fill')
  const percentage = document.getElementById('startup-percentage')
  const status = document.getElementById('startup-status')
  const actions = document.getElementById('startup-actions')
  const retry = document.getElementById('startup-retry')
  const proceed = document.getElementById('startup-continue')
  const root = document.getElementById('root')
  const images = []
  const motion = gsap.matchMedia()
  let busy = false
  let displayedProgress = 0
  let pendingSources = []
  let App
  let dependenciesReady
  let retryAction = () => { void loadImages().catch(showStartupError) }

  loader.dataset.active = 'true'
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.startup-gift', { y: -9, rotation: -2, duration: 1.7, repeat: -1, yoyo: true, ease: 'sine.inOut' })
    gsap.to('.startup-sparkle', { opacity: 0.25, scale: 0.65, duration: 1.25, stagger: 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut' })
  }, loader)

  function showProgress(value) {
    displayedProgress = Math.max(displayedProgress, Math.min(100, Math.round(value)))
    progress.setAttribute('aria-valuenow', String(displayedProgress))
    percentage.textContent = `${displayedProgress}%`
    gsap.to(fill, {
      scaleX: displayedProgress / 100,
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.25,
      ease: 'power1.out', overwrite: true,
    })
  }

  async function revealPresentation() {
    if (busy) return
    busy = true
    actions.hidden = true
    showProgress(100)
    status.textContent = 'Let the festivities begin.'
    // The presentation has not existed behind the loader: its timers and entrance
    // animations start here, with downloaded JS, decoded images and fonts ready.
    mount(App, images)
    await nextPaint()
    root.inert = false
    root.removeAttribute('aria-hidden')
    document.body.removeAttribute('aria-busy')
    const finish = () => {
      motion.revert()
      gsap.killTweensOf(fill)
      loader.remove()
      // Focus the presentation canvas without triggering navigation or a draw.
      root.querySelector('.stage')?.focus({ preventScroll: true })
    }
    gsap.to(loader, {
      autoAlpha: 0,
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.32,
      ease: 'power2.out', onComplete: finish,
    })
  }

  async function loadImages() {
    if (busy) return
    busy = true
    actions.hidden = true
    status.textContent = 'A little Christmas magic is on its way.'
    const [result] = await Promise.all([
      preloadImages(pendingSources, {
        onProgress: ({ completed, total }) => showProgress(5 + (total ? completed / total : 1) * 90),
      }),
      dependenciesReady,
    ])
    images.push(...result.images)
    pendingSources = result.failedSources
    busy = false
    if (pendingSources.length) {
      // A broken connection must never leave the event display stuck forever,
      // or silently claim all artwork is ready when it is not.
      status.textContent = 'A few decorations couldn’t load. Try again?'
      actions.hidden = false
      retry.focus({ preventScroll: true })
      return
    }
    await revealPresentation()
  }

  function showStartupError(error) {
    console.error('The presentation could not start.', error)
    busy = false
    status.textContent = 'The show couldn’t load. Please reload and try again.'
    actions.hidden = false
    proceed.hidden = true
    retry.textContent = 'Reload'
    retryAction = () => window.location.reload()
  }

  retry.addEventListener('click', () => retryAction())
  proceed.addEventListener('click', () => { void revealPresentation() })

  try {
    const [application, assets] = await Promise.all([
      withStartupDeadline(import('../../app/App.jsx')),
      withStartupDeadline(import('./presentationAssets.js')),
    ])
    App = application.default
    // App's stylesheet is now registered. Font work runs alongside the images.
    dependenciesReady = waitForFonts()
    pendingSources = assets.presentationImageSources
    showProgress(5)
    await loadImages()
  } catch (error) {
    showStartupError(error)
  }
}

