/** Fail a stalled startup dependency so the loading screen can offer recovery. */
export function withStartupDeadline(promise, timeoutMs = 60_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('The presentation took too long to load. Please reload and try again.'))
    }, timeoutMs)
    Promise.resolve(promise).then(
      (value) => { clearTimeout(timer); resolve(value) },
      (error) => { clearTimeout(timer); reject(error) },
    )
  })
}
