import type { ShelterKind } from '@/lib/shelters'
import { At, Drawing, Line } from './shapes'

const RIBS = Array.from({ length: 9 }, (_, i) => `M${110 + i * 2} -17L${8 + i * 28} 43`).join('')
const SCHOOL_RIBS = Array.from({ length: 12 }, (_, i) => `M${24 + i * 18.4} 15L${8 + i * 21.3} 42`).join('')
const ROOM = '#ffd98a'

const lights = (filled: number) => (filled >= 1 ? 10 : filled <= 0 ? 0 : Math.min(9, Math.max(1, Math.round(filled * 10))))

function People({ filled }: { filled: number }) {
  const inside = lights(filled)
  return Array.from({ length: 10 }, (_, i) => (
    <g key={i} transform={`translate(${30 + i * 20.5} 88)`} fill="#5a3a20" data-part={i < inside ? 'person' : undefined} opacity={i < inside ? 1 : 0.16}>
      <circle r="4.5" />
      <path d="M-7 20Q-7 6 0 6T7 20Z" />
    </g>
  ))
}

/** Five windows with two people in each, for the school and the hall. */
function Rooms({ filled, wall, sill }: { filled: number; wall: string; sill: string }) {
  const windows = [0, 1, 2, 3, 4].map((i) => 22 + i * 41)
  return (
    <>
      <rect x="10" y="40" width="230" height="68" fill={wall} />
      {windows.map((x) => (
        <rect key={x} x={x} y="60" width="36" height="40" fill={ROOM} />
      ))}
      <People filled={filled} />
      <rect x="10" y="100" width="230" height="8" fill={sill} />
    </>
  )
}

/** An evacuation center at night, 250 by 113 plus its roof. Ten people show how full it is. */
export function CenterShape({ kind, filled }: { kind: ShelterKind; filled: number }) {
  return (
    <g>
      {kind === 'court' && (
        <>
          <rect x="14" y="46" width="222" height="62" fill={ROOM} />
          <rect x="14" y="46" width="222" height="14" opacity=".14" />
          <People filled={filled} />
          <path d="M6 38h6v72h-6ZM78 38h6v72h-6ZM160 38h6v72h-6ZM234 38h6v72h-6Z" fill="#24394e" />
          <path d="M-12 44Q95 -26 122 -18L250 44Z" fill="#2c62c9" />
          <path d="M122 -18L250 44H112Z" fill="#1b469d" />
          <Line d={RIBS} color="#153a86" width={1} />
          <rect x="-14" y="43" width="268" height="4" fill="#153a86" />
        </>
      )}
      {kind === 'school' && (
        <>
          <Rooms filled={filled} wall="#a8916a" sill="#8c7652" />
          <path d="M-4 43L18 14H232L254 43Z" fill="#1d6b46" />
          <Line d={SCHOOL_RIBS} color="#14502f" width={1} />
          <rect x="-6" y="42" width="262" height="4" fill="#14502f" />
          <Line d="M125 14V-20" color="#dfe7ed" width={2} />
          <path d="M126 -20h22v13h-22Z" fill="#c9252d" />
        </>
      )}
      {kind === 'hall' && (
        <>
          <Rooms filled={filled} wall="#8b98a4" sill="#717f8c" />
          <path d="M-6 43L26 16H224L256 43Z" fill="#2c62c9" />
          <path d="M84 43L125 4L166 43Z" fill="#1b469d" />
          <circle cx="125" cy="29" r="5.5" fill={ROOM} />
          <rect x="-8" y="42" width="266" height="4" fill="#153a86" />
        </>
      )}
      <rect x="-8" y="108" width="258" height="5" fill="#101f30" />
    </g>
  )
}

export function Building({ kind, filled }: { kind: ShelterKind; filled: number }) {
  return (
    <Drawing viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice" className="size-full">
      <path d="M0 62L60 28L120 52L200 12L270 48L360 24V170H0Z" fill="#2b4963" />
      <path d="M0 114Q180 88 360 114V170H0Z" fill="#122638" />
      <At x={52} y={42} scale={1.02}>
        <CenterShape kind={kind} filled={filled} />
      </At>
    </Drawing>
  )
}

/** The small picture beside each center in the list. */
export function Thumb({ kind }: { kind: ShelterKind }) {
  return (
    <Drawing viewBox="0 0 72 64" className="size-full">
      <rect width="72" height="64" fill="#dfe7ed" />
      {kind === 'school' && (
        <>
          <rect x="12" y="28" width="48" height="24" fill="#f2dcae" />
          <path d="M8 29L18 16H56L64 29Z" fill="#17653f" />
          <path d="M18 34h7v8h-7ZM30 34h7v8h-7ZM42 34h7v8h-7Z" fill="#6b5232" />
          <Line d="M36 16V7" color="#24394e" width={1.5} />
          <path d="M36 7h9v5h-9Z" fill="#c9252d" />
        </>
      )}
      {kind === 'hall' && (
        <>
          <rect x="10" y="28" width="52" height="24" fill="#f6f2e8" />
          <path d="M6 29L30 14L66 29Z" fill="#0b47c2" />
          <rect x="32" y="36" width="9" height="16" fill="#6d5138" />
          <path d="M17 35h9v8h-9ZM47 35h9v8h-9Z" fill="#7f9fb0" />
        </>
      )}
      {kind === 'court' && (
        <>
          <rect x="10" y="30" width="52" height="22" fill="#ffd98a" />
          <path d="M8 28h3v26h-3ZM25 28h3v26h-3ZM44 28h3v26h-3ZM61 28h3v26h-3Z" fill="#24394e" />
          <path d="M4 30Q28 10 34 12L68 30Z" fill="#0b47c2" />
        </>
      )}
      <rect x="6" y="52" width="60" height="2" fill="#a9bac7" />
    </Drawing>
  )
}
