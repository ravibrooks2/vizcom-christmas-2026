import { useEffect } from 'react'
import { holdingPhotos } from '../../../data/photos.js'
import { winnerEntryKeyAction } from '../model/winnerEntryKeyAction.js'

const navigationActions = {
  arrowright: 'NEXT', ' ': 'NEXT', pagedown: 'NEXT',
  arrowleft: 'BACK', pageup: 'BACK', home: 'HOME', end: 'END', w: 'OPEN_WINNER',
}

export function presentationNavigationAction(key, { slideId, holdingMode } = {}) {
  const type = navigationActions[key.toLowerCase()] ?? null
  if (holdingMode && !(holdingMode === 'placeholders' && slideId === 'intermission' && type === 'NEXT')) return null
  return type
}

export function isInteractive(target) {
  return target instanceof Element && (target.isContentEditable || Boolean(
    target.closest('a, button, input, textarea, select, summary, dialog, [role="button"], [role="link"]'),
  ))
}

export function usePresentationKeyboard({ state, slide, dispatch }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.defaultPrevented) return
      if (state.dialog) {
        const type = winnerEntryKeyAction(event)
        if (type) {
          event.preventDefault()
          dispatch({ type })
        }
        return
      }
      const key = event.key.toLowerCase()
      if (event.ctrlKey && event.altKey && !event.metaKey && !event.shiftKey && key === 'r') {
        event.preventDefault()
        if (!event.repeat) dispatch({ type: 'RESET' })
        return
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (key === 'h') {
        event.preventDefault()
        if (!event.repeat) dispatch({ type: 'TOGGLE_HOLDING' })
        return
      }
      const navigationAction = presentationNavigationAction(key, { slideId: slide.id, holdingMode: state.holdingMode })
      if (state.holdingMode) {
        if (key === 'escape' || (key === 't' && !event.shiftKey)) {
          event.preventDefault()
          if (!event.repeat) dispatch({ type: key === 't' ? 'TOGGLE_TEXT' : 'RESUME' })
          return
        }
        if (!navigationAction) return
      }
      if (slide.type === 'decision' && !event.shiftKey) {
        const choice = key === '1' || key === 'k' ? 'keep' : ['2', 'r', 'g'].includes(key) ? 'enter' : null
        if (!isInteractive(event.target) && choice) {
          event.preventDefault()
          if (!event.repeat) dispatch({ type: 'COMMIT_DECISION', choice })
          return
        }
      }
      // Restoring focus to an image button keeps presenter navigation available.
      const imageButton = event.target instanceof Element && event.target.closest('.image-expand-button')
      if (isInteractive(event.target) && !imageButton) return
      if (event.shiftKey) return
      const type = navigationAction
      if (type) {
        event.preventDefault()
        if (type !== 'OPEN_WINNER' || !event.repeat) dispatch({ type, hasPhotos: holdingPhotos.length > 0 })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [state.dialog, state.holdingMode, slide.id, slide.type, dispatch])
}
