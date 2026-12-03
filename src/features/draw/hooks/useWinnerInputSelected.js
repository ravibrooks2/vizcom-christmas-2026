import { useSyncExternalStore } from 'react'

function subscribe(onChange) {
  document.addEventListener('focusin', onChange)
  document.addEventListener('focusout', onChange)
  return () => {
    document.removeEventListener('focusin', onChange)
    document.removeEventListener('focusout', onChange)
  }
}

function isSelected() {
  return Boolean(document.activeElement?.hasAttribute('data-winner-number-input'))
}

// Both the main field and the test sidebar control the same decorative display.
export function useWinnerInputSelected() {
  return useSyncExternalStore(subscribe, isSelected, () => false)
}
