import type { Category } from '@/lib/reports'
import { Ground } from './Ground'
import { House, NIGHT_HOUSE } from './House'
import { At, Drawing, LIGHT, Line } from './shapes'

const DARK_HOUSE = { ...NIGHT_HOUSE, lit: false }

/** Drawn between x 226 and 342, so the words beside it stay clear and the small version can crop to it. */
function Figure({ kind }: { kind: Category }) {
  if (kind === 'flood') {
    return (
      <>
        <At x={236} y={34} scale={0.5}>
          <House colors={NIGHT_HOUSE} />
        </At>
        <path d="M-400 102Q-340 97 -280 102T-160 102T-40 102T80 102T200 102T320 102T440 102V140H-400Z" fill="#2d5f85" />
        <Line d="M236 112H268M282 118H330M250 126H290" color="#8fb7d3" width={1.6} />
      </>
    )
  }
  if (kind === 'power') {
    return (
      <>
        <At x={240} y={62} scale={0.38}>
          <House colors={DARK_HOUSE} />
        </At>
        <Line d="M326 120V18M308 30H344M312 40H340" color="#0a1522" width={5} />
        <rect x="329" y="46" width="11" height="17" rx="2" fill="#5d6d7b" />
        <Line d="M310 30Q288 52 280 84L286 92L277 98" color="#8fa3b5" width={2} />
        <path d="M279 98l-9 10h6l-4 10l13 -13h-6l5 -7Z" fill={LIGHT} />
      </>
    )
  }
  if (kind === 'water') {
    return (
      <>
        <path d="M344 40H296Q276 40 276 60V68H290V62Q290 54 298 54H344Z" fill="#b8c5d0" />
        <path d="M304 40V30H296V24H322V30H314V40Z" fill="#c9252d" />
        <rect x="273" y="66" width="20" height="6" rx="1.5" fill="#8fa3b5" />
        <path d="M283 78q-4.500 6 0 9q4.500 -3 0 -9Z" fill="#8cc4ea" />
        <path d="M260 94H308L302 124H266Z" fill="#2c62c9" />
        <path d="M257 91H311V97H257Z" fill="#4b82e8" />
        <Line d="M262 92Q284 74 306 92" color="#8fa3b5" width={1.8} opacity=".7" />
      </>
    )
  }
  return (
    <>
      <path d="M344 60L262 100L268 111L346 78Z" fill="#6d5138" />
      <g fill="#2f6b52">
        <ellipse cx="252" cy="96" rx="22" ry="15" />
        <ellipse cx="238" cy="104" rx="17" ry="11" fill="#24543f" />
        <ellipse cx="262" cy="86" rx="15" ry="11" fill="#3b7d61" />
      </g>
      <path d="M270 92H340V106H270Z" fill="#fff" />
      <path d="M270 92H282L274 106H270ZM294 92H308L300 106H286ZM320 92H334L326 106H312Z" fill="#c9252d" />
      <Line d="M280 106V124M330 106V124" color="#dfe7ed" width={4} />
    </>
  )
}

/** Behind each kind of problem in the first step of a report. */
export function ProblemArt({ kind }: { kind: Category }) {
  return (
    <Ground>
      <Figure kind={kind} />
    </Ground>
  )
}

/** The same picture beside a report in the list. */
export function ProblemThumb({ kind }: { kind: Category }) {
  return (
    <Drawing viewBox="230 18 114 114" preserveAspectRatio="xMidYMid slice" className="size-full">
      <rect x="0" y="0" width="360" height="140" fill="#2b4963" />
      <rect x="0" y="112" width="360" height="30" fill="#122638" />
      <Figure kind={kind} />
    </Drawing>
  )
}
