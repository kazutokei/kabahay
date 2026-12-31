import { useCallback, useEffect, useState } from 'react'

/**
 * Steps on one page that the phone's Back button can undo. 0 means not started.
 * Going forward adds a history entry, so Back returns to the step before.
 */
export function useSteps() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    // Entries left from before a reload must not open a step by themselves.
    const onBack = (e: PopStateEvent) => setStep((now) => (now ? Number(e.state?.silongStep ?? 0) : 0))
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])
  const next = useCallback(() => {
    window.history.pushState({ silongStep: step + 1 }, '')
    setStep(step + 1)
  }, [step])
  const back = useCallback(() => window.history.back(), [])
  /** Leave from any step, taking its history entries along. */
  const finish = useCallback(() => {
    setStep(0)
    window.history.go(-step)
  }, [step])
  return { step, next, back, finish }
}
