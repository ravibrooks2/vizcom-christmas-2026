import { useEffect, useState } from 'react'
import { isTestModeShortcut } from '../model/shortcut.js'

// Test mode changes the controls shown, while the existing draw state stays intact.
export function useTestMode() {
  const [testMode, setTestMode] = useState(false)

  useEffect(() => {
    function onKeyDown(event) {
      if (event.defaultPrevented || !isTestModeShortcut(event)) return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) setTestMode((current) => !current)
    }

    // Capture also works inside winner entry, which stops bubbling keys.
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])

  return testMode
}
