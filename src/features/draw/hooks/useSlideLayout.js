import { useLayoutEffect } from 'react'

/** Measure a real or decorative reference slide with the same canvas fitting. */
export function measureSlideContent(slide, content, presentationLayout) {
  if (!slide || !content) return null
  let scale = 1
  let offset = 0
  let bodyScale = 1
  let bodyOffset = 0
  const slideStyle = getComputedStyle(slide)
  const paddingTop = parseFloat(slideStyle.paddingTop)
  const fixedHeader = content.querySelector('[data-slide-fixed-header]')
  const body = content.querySelector('[data-slide-body]')

  if (presentationLayout) {
    // A mobile winner reveal may have scrolled this same slide before resize.
    slide.scrollTop = 0
    const availableHeight = Math.max(1,
      slide.clientHeight - paddingTop - parseFloat(slideStyle.paddingBottom))
    if (body) {
      // Opening layouts fit their body independently, using the whole canvas
      // when a winner celebration omits the ribbon.
      const gap = fixedHeader ? parseFloat(getComputedStyle(content).rowGap) || 0 : 0
      const bodyHeight = Math.max(1, availableHeight - (fixedHeader?.offsetHeight || 0) - gap)
      bodyScale = Math.min(1, bodyHeight / Math.max(1, body.offsetHeight))
      bodyOffset = Math.max(0, (bodyHeight - body.offsetHeight * bodyScale) / 2)
    } else {
      // Include hidden reveals so every beat keeps the same size and position.
      scale = Math.min(1, availableHeight / Math.max(1, content.offsetHeight))
      offset = Math.max(0, (availableHeight - content.offsetHeight * scale) / 2)
    }
  }
  slide.style.setProperty('--slide-fit-scale', scale)
  slide.style.setProperty('--slide-fit-offset', `${offset}px`)
  slide.style.setProperty('--slide-body-fit-scale', bodyScale)
  slide.style.setProperty('--slide-body-fit-offset', `${bodyOffset}px`)

  const intro = slide.querySelector('[data-intro]')
  if (intro) {
    const naturalCenter = intro.offsetTop + intro.offsetHeight / 2
    const center = presentationLayout
      ? paddingTop + offset + naturalCenter * scale
      : content.offsetTop + naturalCenter
    slide.style.setProperty('--intro-offset', slide.classList.contains('prize-round')
      ? '0px'
      : `${(slide.clientHeight / 2 - center + slide.scrollTop) / scale}px`)
  }
  return { scale, offset }
}

// Layout measurements stay isolated from draw rules and React's rendered markup.
export function useSlideLayout(stageRef, {
  slideId, beat, holding, dialog, testMode = false, winnerSpotlight = false, winnerDocking = false,
}) {
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage || holding) return
    const slide = stage.querySelector('.view.active')
    const content = slide?.querySelector('.slide-content')
    if (!slide || !content) return
    let cancelled = false
    function measure() {
      if (cancelled) return
      const presentationLayout = window.matchMedia('(min-width: 801px)').matches
      // Keep the display's layout in canvas coordinates; scale the canvas once
      // so browser zoom and OS display scaling cannot change its proportions.
      const viewportScale = presentationLayout
        ? Math.min(window.innerWidth / stage.clientWidth, window.innerHeight / stage.clientHeight)
        : 1
      stage.style.setProperty('--presentation-viewport-scale', viewportScale)
      stage.style.setProperty('--slide-type-scale', 2)
      stage.style.setProperty('--slide-vw', presentationLayout ? `${stage.clientWidth / 100}px` : '1vw')
      stage.style.setProperty('--slide-vh', presentationLayout ? `${stage.clientHeight / 100}px` : '1vh')
      if (winnerSpotlight || winnerDocking) slide.scrollTop = 0
      measureSlideContent(slide, content, presentationLayout)
    }
    measure()
    const frame = requestAnimationFrame(() => {
      measure()
      const slide = stage.querySelector('.view.active')
      const winner = slide?.querySelector('.winner.in')
      if (winner && !winnerSpotlight && !winnerDocking && window.matchMedia('(max-width: 800px)').matches) {
        const winnerStyle = getComputedStyle(winner)
        const marginTop = parseFloat(winnerStyle.marginBlockStart) || 0
        const marginBottom = parseFloat(winnerStyle.marginBlockEnd) || 0
        const height = winner.offsetHeight + marginTop + marginBottom
        const gap = Math.max(24, (slide.clientHeight - height) / 2)
        slide.scrollTop = Math.max(0, content.offsetTop + winner.offsetTop - marginTop - gap)
      } else if (slide && beat < 3) slide.scrollTop = 0
    })
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(content)
    const body = content.querySelector('[data-slide-body]')
    if (body) observer.observe(body)
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    if (!dialog && !document.activeElement?.closest('[data-test-controls]')) {
      stage.focus({ preventScroll: true })
    }
    return () => {
      cancelled = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
    }
  }, [stageRef, slideId, beat, holding, dialog, testMode, winnerSpotlight, winnerDocking])
}
