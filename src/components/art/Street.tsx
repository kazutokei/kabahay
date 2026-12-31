import { useId } from 'react'
import { FLOOD, type FloodDepth } from '@/lib/reports'
import { Adult, Water } from './Person'
import { At, Drawing, Line } from './shapes'

/** Everything standing in the street is drawn at this many units to an inch, so the water can be compared with all of it. */
export const STREET = { inch: 1.55, ground: 176 }
const POST = Array.from({ length: 8 }, (_, i) => i)

/** The front of a jeepney, in inches, with its tires on 0. A tire is 26 inches tall, like the "tire-deep" mark. */
function Jeepney() {
  return (
    <g>
      <path d="M0 -14V-84Q0 -88 5 -88H150Q158 -88 162 -80L172 -52H222Q232 -51 233 -42V-14Z" fill="#c8d3dc" />
      <path d="M0 -88H150Q156 -88 159 -84H0Z" fill="#c9252d" />
      <path d="M0 -76H26V-54H0ZM34 -76H66V-54H34ZM74 -76H106V-54H74ZM114 -76H144V-54H114Z" fill="#ffcf70" />
      <path d="M150 -76H156L164 -54H150Z" fill="#7f9fb0" />
      <path d="M0 -48H168V-40H0Z" fill="#0b47c2" />
      <path d="M0 -38H168V-34H0Z" fill="#ffc24a" />
      <path d="M176 -45H226V-40H176ZM176 -36H226V-31H176Z" fill="#93a4b2" />
      <circle cx="228" cy="-32" r="4.5" fill="#fff3d0" />
      <path d="M0 -18H238V-12H0Z" fill="#5d6d7b" />
      <Line d="M178 -52V-59M188 -52V-59M174 -59H192" color="#c8d3dc" width={2} />
      {[62, 200].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-13" r="13" fill="#0a1420" />
          <circle cx={x} cy="-13" r="5.5" fill="#93a4b2" />
        </g>
      ))}
    </g>
  )
}

/** A barangay street with the water at a reported depth. With no depth it is simply a street. */
export function Street({ depth }: { depth?: FloodDepth }) {
  const id = useId()
  const { inch, ground } = STREET
  return (
    <Drawing viewBox="0 0 360 190" preserveAspectRatio="xMidYMax slice" className="size-full">
      <path d="M0 74L50 44L104 66L172 30L236 62L300 38L360 58V190H0Z" fill="#2b4963" />
      <path d="M0 104H24V84L50 70L76 84V100H112V78H168V104H196V88L226 72L256 88V108H292V82H346V104H360V190H0Z" fill="#1b354c" />
      <path d="M36 92h9v10h-9ZM126 88h9v9h-9ZM146 88h9v9h-9ZM214 96h9v10h-9ZM304 92h9v9h-9Z" fill="#ffcf70" opacity=".85" />
      <Line d="M288 178V22M272 34H304M276 44H300" color="#0f1f30" width={4} />
      <Line d="M0 26Q140 58 274 32M0 38Q140 70 278 42M302 32Q334 42 360 36M298 42Q330 54 360 48" color="#0f1f30" width={1.3} />
      <rect y={ground} width="360" height="20" fill="#0f1f30" />
      <At x={-150} y={ground} scale={inch}>
        <Jeepney />
      </At>
      <At x={254} y={ground}>
        <Adult height={64 * inch} />
      </At>
      {POST.map((i) => (
        <rect key={i} x="318" y={ground - (i + 1) * 8 * inch} width="13" height={8 * inch} fill={i % 2 ? '#ffffff' : '#c9252d'} />
      ))}
      {depth && <Water id={id} y={ground - FLOOD[depth].inches * inch} width={360} bottom={190} />}
    </Drawing>
  )
}
