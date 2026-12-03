import { useLayoutEffect } from 'react'

/** Keep the CSS type size whenever it fits; shrink longer headings to their row. */
export function useSingleLineHeading(headingRef, content) {
  useLayoutEffect(() => {
    const heading = headingRef.current
    if (!heading) return
    let disposed = false
    let frame = 0

    function fit() {
      if (disposed) return
      heading.style.removeProperty('font-size')
      const text = document.createRange()
      text.selectNodeContents(heading)
      // Range includes text overflowing either side of a centered heading.
      // Both rectangles share the presentation canvas's scale.
      const availableWidth = heading.getBoundingClientRect().width
      const textWidth = text.getBoundingClientRect().width
      if (availableWidth > 0 && textWidth > availableWidth) {
        const fontSize = parseFloat(getComputedStyle(heading).fontSize)
        // A little rounding room avoids the last glyph clipping at fractional widths.
        heading.style.fontSize = `${fontSize * availableWidth / textWidth * 0.99}px`
      }
    }

    function scheduleFit() {
      if (disposed || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        fit()
      })
    }

    fit()
    // Font-size changes resize the heading itself; measure on the next frame so
    // the observer can finish delivering its current layout notifications.
    const observer = new ResizeObserver(scheduleFit)
    observer.observe(heading)
    observer.observe(heading.parentElement)
    window.addEventListener('resize', scheduleFit)
    document.fonts?.ready.then(scheduleFit)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', scheduleFit)
    }
  }, [headingRef, content])
}
