/** Entry navigation works even while its numeric field has keyboard focus. */
export function winnerEntryKeyAction(event) {
  if (event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing || event.repeat ||
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null
  if (event.key === 'Escape') return 'CLOSE_WINNER'
  return event.key === 'ArrowLeft' || event.key === 'PageUp' ? 'BACK' : null
}
