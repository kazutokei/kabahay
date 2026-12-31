import type { ReactNode } from 'react'

/** Small versions of things already drawn in the app: the hut, the center with its flag, the flood post, and a person who is okay. */
export type NavIconName = 'hut' | 'center' | 'post' | 'person'

const LINE: Record<NavIconName, string> = {
  hut: 'M-13 -.5L-3.5 -11.5H3.5L13 -.5ZM-9 -.5V7.5H9V-.5M-6 7.5V11.5M6 7.5V11.5M0 -.5V7.5',
  center: 'M-13.5 0L-10 -5.5H10L13.5 0ZM-11 0V11H11V0M0 -5.5V-12H6V-8.7H0M-4 11V5H4V11',
  post: 'M-4 2.5V-11.5H4V3.5M-4 -6.8H4M-4 -2.1H4M-14 5.5q3.5 -3.6 7 0t7 0t7 0t7 0M-14 10.5q3.5 -3.6 7 0t7 0t7 0t7 0',
  person: 'M-3 -10.7a4.2 4.2 0 1 0 .01 0ZM-12 11C-12 1.5 -2 1 2.5 4.5M3 7.5L6.5 11L13 3.5',
}
/** Windows, doors and bands are holes, so the lamp behind lights them. */
const SOLID: Record<NavIconName, ReactNode> = {
  hut: <path d="M-14.5 0L-4 -12.5H4L14.5 0ZM-10 1.5H10V8H7.5V12H4.7V8H-4.7V12H-7.5V8H-10ZM-6.5 3.3V6H-1V3.3ZM1 3.3V6H6.5V3.3Z" />,
  center: <path d="M-1.2 -13H7V-8H1.2V-6.7H10.5L14.5 .2H-14.5L-10.5 -6.7H-1.2ZM-12 1.6H12V12H4.5V5H-4.5V12H-12Z" />,
  post: (
    <>
      <path d="M-4.8 -12.5H4.8V5H-4.8ZM-3.2 -8.3V-4.6H3.2V-8.3ZM-3.2 -.4V5H3.2V-.4Z" />
      <path d="M-14 5q3.5 -3.6 7 0t7 0t7 0t7 0V12H-14Z" />
    </>
  ),
  person: (
    <>
      <path d="M-3 -12a5.2 5.2 0 1 0 .01 0ZM-13 11.5C-13 1.5 -2.5 .3 1.5 3.2L-.5 6.5L4 11.5Z" />
      <path d="M3 7.3L6.7 11L13 3.3" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
}

/** An outline, or solid while its tab is open. Both are always there, so one can fade into the other. */
export function NavIcon({ name, open }: { name: NavIconName; open: boolean }) {
  return (
    <svg width="30" height="26" viewBox="-15 -13 30 26" aria-hidden="true" className="transition-transform duration-150 group-active:scale-[0.88]">
      <path className="nav-face" opacity={open ? 0 : 1} d={LINE[name]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g className="nav-face" opacity={open ? 1 : 0} fill="currentColor" fillRule="evenodd">
        {SOLID[name]}
      </g>
    </svg>
  )
}
