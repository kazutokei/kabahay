import { useId, type ReactNode } from 'react'
import { Drawing, Fade } from './shapes'

/** The night behind a picture you can choose. The ground stretches to any width; the picture stays whole, on the right, clear of the words. */
export function Ground({ help, children }: { help?: boolean; children: ReactNode }) {
  const id = useId()
  return (
    <>
      <Drawing viewBox="16 0 328 134" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <Fade id={id} stops={help ? [[0, '#5d1219'], [1, '#9e2a32']] : [[0, '#0f2036'], [1, '#3f627e']]} />
        </defs>
        <rect width="360" height="134" fill={`url(#${id})`} />
        <path d="M16 104Q180 82 344 100V134H16Z" fill={help ? '#3e0b10' : '#122638'} />
      </Drawing>
      <Drawing viewBox="16 0 328 134" preserveAspectRatio="xMaxYMax meet" className="absolute inset-0 size-full overflow-visible">
        <g data-part="figure">{children}</g>
      </Drawing>
    </>
  )
}
