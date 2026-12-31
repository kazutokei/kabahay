import { useId } from 'react'
import { DEPTHS, FLOOD, type FloodDepth } from '@/lib/reports'
import { At, Drawing, Fade, LIGHT, Line } from './shapes'

const TALL = 64 // inches: an average Filipino adult

/** An adult with no face, standing on 0,0. */
export function Adult({ height, raised }: { height: number; raised?: boolean }) {
  const skin = '#8d5a3b'
  const k = height / 300
  return (
    <g transform={`scale(${k}) translate(-50 -297)`}>
      <path
        d={raised
          ? 'M29 62Q14 40 17 4L25 2Q27 34 41 56ZM71 62Q86 40 83 4L75 2Q73 34 59 56Z'
          : 'M27 60Q18 90 17 118L14 154Q17 162 22 155L28 120L36 84ZM73 60Q82 90 83 118L86 154Q83 162 78 155L72 120L64 84Z'}
        fill={skin}
      />
      <path d="M33 210L35 288H46L49 210ZM67 210L65 288H54L51 210Z" fill={skin} />
      <path d="M32 288H47V297H26Q26 291 32 288ZM68 288H53V297H74Q74 291 68 288Z" fill="#0c1b2e" />
      <path d="M31 134H69L71 216H52.5L50 160L47.5 216H29Z" fill="#1d3148" />
      <path d="M41 49Q50 55 59 49Q74 52 79 64L82 98L71 101L69 88V140H31V88L29 101L18 98L21 64Q26 52 41 49Z" fill="#f2f5f7" />
      <path d="M44 36H56V50Q50 56 44 50Z" fill={skin} />
      <ellipse cx="50" cy="23" rx="13.5" ry="17" fill={skin} />
      <path d="M36 24Q33 3 50 3Q67 3 64 24Q62 14 56 12Q44 16 38 14Q36 18 36 24Z" fill="#15191f" />
    </g>
  )
}

export function Water({ id, y, width, bottom }: { id: string; y: number; width: number; bottom: number }) {
  return (
    <>
      <defs>
        <Fade id={id} stops={[[0, '#5b8fb4', 0.72], [1, '#1b4766', 0.94]]} />
      </defs>
      <rect data-part="water" x="0" y={y} width={width} height={bottom - y} fill={`url(#${id})`} />
      <rect y={y} width={width} height="2" fill="#e4f1f9" />
    </>
  )
}

const share = (depth: FloodDepth) => FLOOD[depth].inches / TALL

/** The small picture beside a flood report. */
export function FloodPerson({ depth }: { depth: FloodDepth }) {
  const id = useId()
  return (
    <Drawing viewBox="0 0 92 128" preserveAspectRatio="xMidYMax slice" className="size-full">
      <rect width="92" height="128" fill="#c9d9e3" />
      <path d="M0 50H24V34H54V56H92V128H0Z" fill="#a9c0ce" />
      <At x={46} y={126}>
        <Adult height={116} />
      </At>
      <Water id={id} y={126 - 116 * share(depth)} width={92} bottom={128} />
    </Drawing>
  )
}

/** Where things stand in the depth step. The list beside it has one 48-unit row for each depth, deepest first. */
export const GAUGE = { width: 168, height: 336, floor: 326, person: 290, post: 104 }
const MARKS = Array.from({ length: 11 }, (_, i) => i)

/** A person beside a red and white street gauge, with a line from each true height to its row in the list. */
export function Gauge({ depth }: { depth?: FloodDepth }) {
  const id = useId()
  const { width, height, floor, person, post } = GAUGE
  const mark = person / 10
  const level = (d: FloodDepth) => floor - person * share(d)
  return (
    <Drawing viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="size-full">
      <defs>
        <Fade id={`${id}s`} stops={[[0, '#a9c3d3'], [1, '#dfe9ee']]} />
      </defs>
      <rect width={width} height={height} fill={`url(#${id}s)`} />
      <path d="M0 130H26V96H58V150H92V84H132V120H168V336H0Z" fill="#93b0c1" />
      <path d="M0 206H34V176H76V200H140V170H168V336H0Z" fill="#7d9db1" />
      <rect y={floor} width={width} height={height - floor} fill="#5d6b76" />
      {MARKS.map((i) => (
        <rect key={i} x={post} y={floor - (i + 1) * mark} width="16" height={mark} fill={i % 2 ? '#ffffff' : '#c9252d'} />
      ))}
      <At x={54} y={floor}>
        <Adult height={person} />
      </At>
      {depth && (
        <>
          <defs>
            <Fade id={`${id}w`} stops={[[0, '#5b8fb4', 0.72], [1, '#1b4766', 0.94]]} />
          </defs>
          <rect data-part="water" className="gauge-water" x="0" y={level(depth)} width={width} height={height - level(depth)} fill={`url(#${id}w)`} />
          <rect className="gauge-water" y={level(depth)} width={width} height="2" fill="#e4f1f9" />
        </>
      )}
      {[...DEPTHS].reverse().map((d, i) => (
        <Line key={d} d={`M${post + 16} ${level(d)}H${post + 26}L${width} ${24 + i * 48}`} color={d === depth ? '#0c1b2e' : '#ffffff'} width={d === depth ? 2.5 : 1.5} />
      ))}
    </Drawing>
  )
}

/** Someone standing beside a map pin: safe, but not at home. */
export function AtPin() {
  return (
    <>
      <path d="M244 116C236 98 222 90 222 74A22 22 0 1 1 266 74C266 90 252 98 244 116Z" fill={LIGHT} />
      <circle cx="244" cy="74" r="8.5" fill="#122638" />
      <At x={302} y={118}>
        <Adult height={88} />
      </At>
    </>
  )
}

/** Someone on a roof, asking for help. */
export function OnRoof() {
  return (
    <>
      <path d="M196 134L262 100L272 100L344 126V134Z" fill="#1b469d" />
      <At x={267} y={103}>
        <Adult height={70} raised />
      </At>
    </>
  )
}
