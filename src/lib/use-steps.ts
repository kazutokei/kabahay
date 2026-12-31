import { useCallback, useEffect, useState } from 'react'

/**
 * Steps on one page that the phone's Back button can undo. 0 means not started.
 * Going forward adds a history entry, so Back returns to the step before.
 * With `resume` (only for parts that never render on the server), returning from another page or reloading opens the step the person was on.
 */
export function useSteps(resume = false) {
  const [step, setStep] = useState(() => (resume ? Number(window.history.state?.kabahayStep ?? 0) : 0))
  useEffect(() => {
    // Entries left from before a reload must not open a step by themselves.
    const onBack = (e: PopStateEvent) => setStep((now) => (now || resume ? Number(e.state?.kabahayStep ?? 0) : 0))
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [resume])
  const next = useCallback(() => {
    window.history.pushState({ kabahayStep: step + 1 }, '')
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
