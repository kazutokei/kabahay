import type { CheckIn } from '@/lib/checkin'
import { CenterShape } from './Building'
import { Ground } from './Ground'
import { House, NIGHT_HOUSE } from './House'
import { AtPin, OnRoof } from './Person'
import { At } from './shapes'

/** Behind each "How are you?" choice. */
export function CheckInArt({ status }: { status: CheckIn['status'] }) {
  return (
    <Ground help={status === 'need_assistance'}>
      {status === 'safe_home' && (
        <At x={200} y={36} scale={0.66}>
          <House colors={NIGHT_HOUSE} />
        </At>
      )}
      {status === 'safe_elsewhere' && <AtPin />}
      {status === 'evacuation_center' && (
        <At x={186} y={46} scale={0.58}>
          <CenterShape kind="court" filled={0.6} />
        </At>
      )}
      {status === 'need_assistance' && <OnRoof />}
    </Ground>
  )
}
