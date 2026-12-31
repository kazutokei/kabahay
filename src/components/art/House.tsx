import { LIGHT, Line } from './shapes'

export interface HouseColors {
  post: string
  wall: string
  glass: string
  door: string
  roof: [light: string, dark: string]
  rib: string
  lit: boolean
}
export const NIGHT_HOUSE: HouseColors = {
  post: '#0d1a28', wall: '#33485c', glass: '#1d3042', door: '#1b2c3d', roof: ['#2c62c9', '#1b469d'], rib: '#153a86', lit: true,
}

const BOARDS = Array.from({ length: 7 }, (_, i) => `M10 ${56.5 + i * 7}H170`).join('')
const RIBS =
  Array.from({ length: 14 }, (_, i) => `M${66 + i * 2.2} -11L${70 + i * 9.5} 45`).join('') +
  Array.from({ length: 7 }, (_, i) => `M${62 - i * 1.5} -11L${54 - i * 10} 45`).join('')

/** The house on stilts. Its roof has the logo's off-center peak. Drawn in a 212 by 176 space. */
export function House({ colors: c }: { colors: HouseColors }) {
  const window = c.lit ? LIGHT : c.glass
  return (
    <g>
      <path d="M16 104h5v58h-5ZM58 104h5v58h-5ZM112 104h5v58h-5ZM160 104h5v58h-5Z" fill={c.post} />
      <Line d="M18 112L58 158M112 158L162 112" color={c.post} width={2} />
      <rect x="10" y="42" width="160" height="62" fill={c.wall} />
      <rect x="10" y="42" width="160" height="9" opacity=".22" />
      <path d={BOARDS} stroke="#000" opacity=".1" />
      <g data-part={c.lit ? 'lit' : undefined}>
        <rect x="24" y="58" width="58" height="32" fill={window} />
        {c.lit && (
          <g fill="#6b4320">
            <circle cx="53" cy="77" r="4.5" />
            <path d="M45 90q1 -8 8 -8t8 8Z" />
          </g>
        )}
        <Line d="M43.3 58V90M62.7 58V90M24 74H82" color={c.wall} width={2} />
        <rect x="140" y="60" width="18" height="20" fill={window} />
        <Line d="M149 60V80" color={c.wall} width={2} />
      </g>
      <rect x="104" y="56" width="24" height="48" fill={c.door} />
      <rect x="4" y="103" width="174" height="4" fill={c.post} />
      <Line d="M104 107L92 160M126 107L114 160M101 120H123M98 134H120M95 148H117" color={c.post} width={2.5} />
      <path d="M-14 46L62 -14L74 -14L74 46Z" fill={c.roof[0]} />
      <path d="M62 -14L74 -14L196 46H60Z" fill={c.roof[1]} />
      <Line d={RIBS} color={c.rib} width={1} />
      <rect x="-15" y="45" width="212" height="3.5" fill={c.rib} />
    </g>
  )
}
