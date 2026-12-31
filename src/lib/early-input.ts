/**
 * The page can be read before its code has arrived: several seconds on a slow phone. React then clears anything
 * typed or chosen in that time, even "I need help". EARLY_INPUT remembers it from the first moment, and
 * restoreEarlyInput() enters it again once the app is awake.
 */
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
type Early = { fields: Map<Field, string | boolean>; note: (e: Event) => void }

/** Runs in the page head, before anything can be typed. */
export const EARLY_INPUT = `(function(){var m=new Map,n=function(e){var f=e.target;m.delete(f);m.set(f,f.type==='radio'||f.type==='checkbox'?f.checked:f.value)};window.__early={fields:m,note:n};addEventListener('input',n,true)})();`

const isChoice = (el: Field): el is HTMLInputElement => el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')

export function restoreEarlyInput() {
  const holder = window as { __early?: Early }
  const early = holder.__early
  if (!early) return
  delete holder.__early
  window.removeEventListener('input', early.note, true)
  for (const [el, value] of early.fields) {
    if (!el.isConnected) continue
    if (isChoice(el)) {
      // A box that already shows the choice came from saved data. Clicking it would undo it.
      if (el.type === 'checkbox' && el.checked === value) continue
      el.checked = !value
      el.click()
    } else {
      // React ignores a value it thinks it already has, so it first sees an empty field, then the typed text.
      const proto = Object.getPrototypeOf(el) as Field
      el.value = ''
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value)
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
    }
  }
}
