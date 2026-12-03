import { createDrawState, drawReducer } from './drawState.js'

export function createDrawSession(saved = {}) {
  return { live: createDrawState(saved), preview: null }
}

// A rehearsal uses the ordinary draw rules, but never mutates the saved draw.
export function drawSessionReducer(session, action) {
  if (action.type === 'START_PREVIEW') {
    return { ...session, preview: createDrawState({ winners: action.winners }) }
  }
  if (action.type === 'STOP_PREVIEW') {
    return session.preview ? { ...session, preview: null } : session
  }
  const active = session.preview ? 'preview' : 'live'
  const state = drawReducer(session[active], action)
  return state === session[active] ? session : { ...session, [active]: state }
}
