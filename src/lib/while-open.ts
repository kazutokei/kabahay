/** Just over the 15 minutes a forecast counts as new. */
export const REFRESH_MS = 16 * 60_000

/** Runs when KaBahay comes back on screen, and again and again while it stays there. Answers with how to stop. */
export function whileOpen(run: () => void, everyMs = REFRESH_MS) {
  const check = () => {
    if (document.visibilityState === 'visible') run()
  }
  const timer = setInterval(check, everyMs)
  document.addEventListener('visibilitychange', check)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', check)
  }
}
