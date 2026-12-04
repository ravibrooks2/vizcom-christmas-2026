import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import { preloadImages } from './features/startup/model/preloadAssets.js'
import './styles/index.css'
import { startPresentation } from './features/startup/startPresentation.js'

void startPresentation({
  gsap,
  preloadImages,
  mount: (App, images) => {
    const root = createRoot(document.getElementById('root'))
    root.render(<StrictMode><App /></StrictMode>)
    // Keep decoded artwork alive for every later slide, including holding screens.
    window.addEventListener('pagehide', () => { images.length = 0 }, { once: true })
  },
})
