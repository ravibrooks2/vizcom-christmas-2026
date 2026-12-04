import { useCallback, useEffect, useReducer } from 'react'
import { getDrawView, storageKeys } from '../model/drawState.js'
import { createDrawSession, drawSessionReducer } from '../model/drawSession.js'
import { createPreviewWinners } from '../../test-mode/model/previewWinners.js'
import { useDecisionSlideTransition } from '../../finale/hooks/useDecisionSlideTransition.js'

function readSavedDraw() {
  const saved = {}
  for (const [name, key] of Object.entries(storageKeys)) {
    try { saved[name] = JSON.parse(localStorage.getItem(key)) } catch { /* Continue with an in-memory draw. */ }
  }
  return createDrawSession(saved)
}

export function useDraw() {
  const [session, dispatchSession] = useReducer(drawSessionReducer, undefined, readSavedDraw)
  const state = session.preview ?? session.live
  const { winners, finale } = session.live
  const dispatchAction = useCallback((action) => {
    // Generate outside the reducer so React can safely replay pure updates.
    dispatchSession(action.type === 'START_PREVIEW'
      ? { ...action, winners: createPreviewWinners() } : action)
  }, [])
  const view = getDrawView(state)
  const dispatch = useDecisionSlideTransition({ state, slide: view.slide, dispatch: dispatchAction })

  useEffect(() => {
    try {
      if (!Object.keys(winners).length && !finale.locked) {
        for (const key of Object.values(storageKeys)) localStorage.removeItem(key)
      } else {
        localStorage.setItem(storageKeys.winners, JSON.stringify(winners))
        localStorage.setItem(storageKeys.finale, JSON.stringify(finale))
      }
    } catch { /* The presentation also works when browser storage is unavailable. */ }
  }, [winners, finale])

  return { state, dispatch, previewMode: Boolean(session.preview), ...view }
}
