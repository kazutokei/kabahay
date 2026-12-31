import { useId } from 'react'
import type { SafetyStatus } from '@/lib/checkin'
import { Drawing, LIGHT, Line } from './shapes'

/** One person in a circle, as a small house. Lit: news in the last hours. Red roof: needs help. A flag: at an evacuation center. */
export function Neighbor({ status, lit }: { status?: SafetyStatus; lit: boolean }) {
  const id = useId()
  const help = status === 'need_assistance'
  const roof = help ? ['#e0444c', '#b01f27', '#8d161d'] : lit ? ['#3c74de', '#2455b8', '#153a86'] : ['#4a6078', '#3a4e64', '#2b3c50']
  const glass = lit ? LIGHT : '#16273a'
  return (
    <Drawing viewBox="0 0 80 64" className="size-full overflow-visible">
      {lit && (
        <>
          <radialGradient id={id}>
            <stop stopColor={LIGHT} stopOpacity=".42" />
            <stop offset="1" stopColor={LIGHT} stopOpacity="0" />
          </radialGradient>
          <ellipse data-part="glow" cx="40" cy="41" rx="46" ry="26" fill={`url(#${id})`} />
        </>
      )}
      <path d="M18 46h3v16h-3ZM58 46h3v16h-3ZM38 46h3v16h-3Z" fill="#0a1522" />
      <rect x="15" y="28" width="50" height="20" fill={lit ? '#465e75' : '#2c4055'} />
      <g data-part={lit ? 'lit' : undefined} fill={glass}>
        <rect x="21" y="33" width="18" height="11" />
        <rect x="53" y="33" width="8" height="8" />
      </g>
      <Line d="M30 33V44" color={lit ? '#465e75' : '#2c4055'} width={1.2} />
      <rect x="43" y="33" width="7" height="15" fill="#14233a" />
      <path d="M7 30L31 10H35L36 30Z" fill={roof[0]} />
      <path d="M31 10H35L73 30H32Z" fill={roof[1]} />
      <rect x="7" y="29" width="66" height="2" fill={roof[2]} />
      {status === 'evacuation_center' && (
        <>
          <Line d="M56 21V4" color="#dfe7ed" width={1.6} />
          <path d="M57 4h12v7h-12Z" fill="#6ee7b7" />
        </>
      )}
      {status === 'safe_elsewhere' && <path d="M64 21q-6 -7 -6 -12a6 6 0 1 1 12 0q0 5 -6 12ZM64 6.500a2.300 2.300 0 1 0 .01 0Z" fill={LIGHT} fillRule="evenodd" />}
    </Drawing>
  )
}
