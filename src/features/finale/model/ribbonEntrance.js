/** Locate the ribbon in its unanimated header's layout coordinates. */
function ribbonOffset(ribbon, headerWrapper) {
  const visited = new Set()
  let element = ribbon
  let x = 0
  let y = 0
  while (element && element !== headerWrapper) {
    if (visited.has(element) || !Number.isFinite(element.offsetLeft) || !Number.isFinite(element.offsetTop)) return null
    visited.add(element)
    x += element.offsetLeft
    y += element.offsetTop
    const parent = element.offsetParent
    if (parent) {
      const borderX = parent.clientLeft ?? 0
      const borderY = parent.clientTop ?? 0
      if (!Number.isFinite(borderX) || !Number.isFinite(borderY)) return null
      x += borderX
      y += borderY
    }
    element = parent
  }
  return element === headerWrapper && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}

/** Centre the introductory ribbon without reading its animated screen bounds. */
export function getRibbonIntroPose(ribbon, headerWrapper, viewport = {
  width: globalThis.window?.innerWidth, height: globalThis.window?.innerHeight,
}) {
  if (!ribbon || !headerWrapper || ribbon === headerWrapper ||
    typeof headerWrapper.getBoundingClientRect !== 'function') return null
  const width = ribbon.offsetWidth
  const height = ribbon.offsetHeight
  if (![width, height, headerWrapper.offsetWidth, viewport?.width, viewport?.height]
    .every((value) => Number.isFinite(value) && value > 0)) return null
  const headerBounds = headerWrapper.getBoundingClientRect()
  if (!headerBounds || !Number.isFinite(headerBounds.left) || !Number.isFinite(headerBounds.top) ||
    !Number.isFinite(headerBounds.width) || headerBounds.width <= 0) return null
  const offset = ribbonOffset(ribbon, headerWrapper)
  if (!offset) return null
  const canvasScale = headerBounds.width / headerWrapper.offsetWidth
  if (!Number.isFinite(canvasScale) || canvasScale <= 0) return null
  const naturalCenterX = headerBounds.left + (offset.x + width / 2) * canvasScale
  const naturalCenterY = headerBounds.top + (offset.y + height / 2) * canvasScale
  const pose = {
    x: (viewport.width / 2 - naturalCenterX) / canvasScale,
    y: (viewport.height / 2 - naturalCenterY) / canvasScale,
    scale: Math.max(0.1, Math.min(1.2,
      viewport.width * 0.9 / (width * canvasScale),
      viewport.height * 0.45 / (height * canvasScale))),
  }
  return Object.values(pose).every(Number.isFinite) ? pose : null
}
