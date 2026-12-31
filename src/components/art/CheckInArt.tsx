import { useId } from 'react'
import type { CheckIn } from '@/lib/checkin'
import { CenterShape } from './Building'
import { House, NIGHT_HOUSE } from './House'
import { OnRoof } from './Person'
import { At, Drawing, Fade } from './shapes'

/** Behind each "How are you?" choice. The ground stretches to any width; the picture stays whole, on the right, clear of the words. */
export function CheckInArt({ status }: { status: CheckIn['status'] }) {
  const id = useId()
  const help = status === 'need_assistance'
  return (
    <>
      <Drawing viewBox="16 0 328 134" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <Fade id={id} stops={help ? [[0, '#5d1219'], [1, '#9e2a32']] : [[0, '#0f2036'], [1, '#3f627e']]} />
        </defs>
        <rect width="360" height="134" fill={`url(#${id})`} />
        <path d="M16 104Q180 82 344 100V134H16Z" fill={help ? '#3e0b10' : '#122638'} />
      </Drawing>
      <Drawing viewBox="16 0 328 134" preserveAspectRatio="xMaxYMax meet" className="absolute inset-0 size-full">
        <g data-part="figure">
          {status === 'safe_home' && (
            <At x={200} y={36} scale={0.66}>
              <House colors={NIGHT_HOUSE} />
            </At>
          )}
          {status === 'evacuation_center' && (
            <At x={186} y={46} scale={0.58}>
              <CenterShape kind="court" filled={0.6} />
            </At>
          )}
          {help && <OnRoof />}
        </g>
      </Drawing>
    </>
  )
}
