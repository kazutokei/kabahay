import { Line } from './shapes'

/** Fronds made of real leaflets. In wind they all stream to one side. */
function leaves(windy: boolean) {
  const [ox, oy] = windy ? [44, -128] : [4, -140]
  const angles = windy ? [-62, -38, -16, 6, 30, 54, 78] : [-168, -140, -112, -68, -40, -12, 14, 166]
  const steps = 15
  const length = windy ? 78 : 68
  let spines = ''
  let leaflets = ''
  for (const angle of angles) {
    const r = (angle * Math.PI) / 180
    let [px, py] = [ox, oy]
    spines += `M${ox} ${oy}`
    for (let i = 1; i <= steps; i++) {
      const at = i / steps
      const x = ox + Math.cos(r) * length * at + (windy ? 24 * at * at : 0)
      const y = oy + Math.sin(r) * length * at + (windy ? 20 : 44) * at * at
      spines += `L${x.toFixed(1)} ${y.toFixed(1)}`
      const size = Math.hypot(x - px, y - py)
      const [ux, uy] = [(x - px) / size, (y - py) / size]
      const leaf = 17 * Math.sin(Math.PI * (at * 0.86 + 0.1))
      if (i > 1) {
        for (const side of [1, -1]) {
          const dx = ux * leaf * 0.75 - uy * side * leaf * 0.6
          const dy = uy * leaf * 0.75 + ux * side * leaf * 0.6 + 3
          leaflets += `M${x.toFixed(1)} ${y.toFixed(1)}l${dx.toFixed(1)} ${dy.toFixed(1)}`
        }
      }
      px = x
      py = y
    }
  }
  return { spines, leaflets }
}
const CALM = leaves(false)
const WINDY = leaves(true)

/** Stands on 0,0 and grows up. */
export function Palm({ windy, leaf, trunk }: { windy: boolean; leaf: string; trunk: string }) {
  const { spines, leaflets } = windy ? WINDY : CALM
  return (
    <g data-part={windy ? 'palm-bent' : undefined}>
      <Line d={windy ? 'M0 0Q4 -80 44 -128' : 'M0 0Q-8 -80 4 -140'} color={trunk} width={7} />
      <Line d={spines} color={leaf} width={2} />
      <Line d={leaflets} color={leaf} width={2.3} />
    </g>
  )
}
