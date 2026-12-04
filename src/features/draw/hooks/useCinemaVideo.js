import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createCinemaVideoController } from './cinemaVideoController.js'

/** Local playback follows presentation pauses without overriding a manual pause. */
export function useCinemaVideo(videoRef, { source, holding = false, width = 360, height = 640 }) {
  const [state, setState] = useState({ playing: false, muted: false, blocked: false, ended: false,
    ready: false, error: '', width, height })
  const holdingRef = useRef(holding)
  const actionsRef = useRef(null)
  useLayoutEffect(() => {
    holdingRef.current = holding
    actionsRef.current?.sync()
  }, [holding])
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const controller = createCinemaVideoController(video, { source, width, height,
      isHolding: () => holdingRef.current,
      onState: patch => setState(previous => ({ ...previous, ...patch })),
    })
    actionsRef.current = controller
    return () => {
      actionsRef.current = null
      controller.destroy()
    }
  }, [videoRef, source, width, height])

  return { ...state,
    toggle: useCallback(() => actionsRef.current?.toggle(), []),
    restart: useCallback(() => actionsRef.current?.restart(), []),
    retry: useCallback(() => actionsRef.current?.retry(), []),
    toggleMuted: useCallback(() => actionsRef.current?.toggleMuted(), []),
  }
}
