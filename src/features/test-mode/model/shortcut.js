export function isTestModeShortcut(event) {
  return !event.isComposing && event.shiftKey && !event.ctrlKey && !event.altKey &&
    !event.metaKey && event.key?.toLowerCase() === 't'
}
