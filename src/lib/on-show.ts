// Used as refs. Defined once, because a new function on every render would run again and again and steal focus.

/** Move to this as soon as it appears. */
export const focusOnShow = (el: HTMLElement | null) => el?.focus()

/** Make sure this can be seen as soon as it appears. */
export const scrollOnShow = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })
