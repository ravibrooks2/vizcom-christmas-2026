/** Give the presenter a fresh interval whenever the presentation becomes visible. */
export function scheduleVisibleReveal(onReveal, delayMs, visibility = document) {
  let timer
  let cancelled = false
  let fired = false

  function schedule() {
    clearTimeout(timer)
    if (cancelled || fired || visibility.hidden) return
    timer = setTimeout(() => {
      if (cancelled || fired) return
      fired = true
      onReveal()
    }, delayMs)
  }

  schedule()
  visibility.addEventListener('visibilitychange', schedule)
  return () => {
    cancelled = true
    clearTimeout(timer)
    visibility.removeEventListener('visibilitychange', schedule)
  }
}
