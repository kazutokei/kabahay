import { memo, useId } from 'react'
import type { SceneLook } from '@/lib/home'
import { skyName } from '@/lib/sky'
import { House, NIGHT_HOUSE, type HouseColors } from './House'
import { Palm } from './Palm'
import { At, Drawing, Fade, LIGHT, Line } from './shapes'

interface Land {
  hills: [string, string, string, string]
  house: HouseColors
  leaf: string
  trunk: string
  cloud: string
}
const DAY_HOUSE: HouseColors = {
  post: '#4b3a2e', wall: '#d8c3a0', glass: '#7f9fb0', door: '#6d5138', roof: ['#2f6be0', '#0b47c2'], rib: '#093a9f', lit: false,
}
const NIGHT = { house: NIGHT_HOUSE, leaf: '#0c1e2c', trunk: '#0c1e2c' }
const LANDS: Record<ReturnType<typeof skyName>, Land> = {
  clear: { hills: ['#a9c6cd', '#7fa9a8', '#568a7c', '#38705e'], house: DAY_HOUSE, leaf: '#24543f', trunk: '#5d4a3a', cloud: '#ffffff' },
  cloudy: {
    hills: ['#9fb2bd', '#7b979d', '#577a77', '#3b6059'],
    house: { ...DAY_HOUSE, wall: '#c9bba2', roof: ['#3564bd', '#1f4c9f'], rib: '#183f86' },
    leaf: '#28493f', trunk: '#54463a', cloud: '#7f95a5',
  },
  rain: {
    hills: ['#5b7990', '#42627a', '#2e4c5f', '#1f3947'],
    house: { ...NIGHT_HOUSE, post: '#14232f', wall: '#54687a', door: '#2b3d4d', roof: ['#2f66cd', '#1d4aa6'] },
    leaf: '#16303a', trunk: '#16303a', cloud: '#1f3346',
  },
  clearNight: { ...NIGHT, hills: ['#2f4a68', '#223c56', '#182e44', '#101f30'], cloud: '#223c56' },
  cloudyNight: { ...NIGHT, hills: ['#34506a', '#263f56', '#1a3044', '#112232'], cloud: '#0f1c2c' },
  rainNight: { ...NIGHT, hills: ['#375369', '#284258', '#1a3245', '#112433'], cloud: '#122136' },
  storm: { ...NIGHT, hills: ['#3d5d78', '#2b4963', '#1b354c', '#122638'], cloud: '#122136' },
}

const RAIN = Array.from({ length: 170 }, (_, i) => `M${(i * 97) % 390} ${((i * 61) % 670) - 190}l-5 17`).join('')
const NEIGHBORS = [[18, 322, 0.7], [52, 314, 0.6], [92, 320, 0.75], [268, 316, 0.6], [300, 320, 0.7], [332, 324, 0.6]]
const STARS = [[24, 236], [96, 222], [118, 252], [186, 230], [204, 258], [262, 226], [278, 250], [344, 222]]

/**
 * The house under the weather. The sky behind it is painted by the page, so this holds only what stands in it.
 * It may spill above its box: that is where the rain comes from.
 */
export const Scene = memo(function Scene({ look, lights = 'all' }: { look: SceneLook; lights?: 'none' | 'home' | 'all' }) {
  const id = useId()
  const { hills, house: usual, leaf, trunk, cloud } = LANDS[skyName(look)]
  // On first launch the lights come on one by one. Everywhere else they follow the time of day.
  const house = { ...usual, lit: usual.lit && lights !== 'none' }
  const wet = look.sky === 'rain' || look.sky === 'storm'
  const clearDay = look.sky === 'clear' && !look.night
  const clouds = clearDay
    ? [[80, 238, 90, 11, 0.8], [250, 262, 90, 8, 0.7]]
    : look.sky === 'cloudy'
      ? [[70, 236, 130, 15, 0.55], [300, 226, 130, 16, 0.5], [200, 258, 120, 12, 0.4]]
      : [[60, 232, 120, 16, 0.7], [290, 222, 130, 18, 0.7], [190, 250, 110, 12, 0.6]]
  return (
    <Drawing viewBox="0 246 360 240" preserveAspectRatio="xMidYMax slice" className="size-full overflow-visible">
      <defs>
        <Fade id={`${id}w`} stops={[[0, '#38607e'], [1, '#122a40']]} />
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={LIGHT} stopOpacity=".5" />
          <stop offset="1" stopColor={LIGHT} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>
      {clearDay && <circle data-part="sun" cx="318" cy="292" r="17" fill="#fff6dc" />}
      {look.sky === 'clear' && look.night && (
        <>
          <path data-part="moon" d="M322 267a20 20 0 1 0 11 34.5a16.4 16.4 0 1 1 -11 -34.5Z" fill="#f4ecd2" />
          <g fill="#dfe8f3" opacity=".75">
            {STARS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="1.3" />
            ))}
          </g>
        </>
      )}
      {!(look.sky === 'clear' && look.night) && (
        <g data-part="cloud" filter={`url(#${id}b)`} fill={cloud}>
          {clouds.map(([cx, cy, rx, ry, opacity]) => (
            <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} opacity={opacity} />
          ))}
        </g>
      )}
      <path d="M0 310L40 288L84 306L150 262L206 298L256 274L312 312L360 300V486H0Z" fill={hills[0]} />
      <path d="M0 340Q70 306 140 334T280 326T360 336V486H0Z" fill={hills[1]} />
      {NEIGHBORS.map(([x, y, scale]) => (
        <At key={x} x={x} y={y} scale={scale}>
          <path d="M0 12L9 0L30 12V26H0Z" fill={hills[2]} />
          <path d="M6 15h6v5h-6ZM18 15h6v5h-6Z" fill={house.lit && lights === 'all' ? LIGHT : hills[0]} />
        </At>
      ))}
      <path d="M0 386Q90 340 190 368T360 356V486H0Z" fill={hills[2]} />
      <path d="M0 430Q120 398 230 412T360 404V486H0Z" fill={hills[3]} />
      <At x={look.windy ? 34 : 60} y={440} scale={look.windy ? 0.94 : 0.98}>
        <Palm windy={look.windy} leaf={leaf} trunk={trunk} />
      </At>
      {house.lit && <ellipse className="glow" cx="208" cy="368" rx="110" ry="70" fill={`url(#${id}g)`} />}
      <At x={150} y={298} scale={0.96}>
        <House colors={house} />
      </At>
      {look.water ? (
        <g data-part="water">
          <rect y="440" width="360" height="50" fill={`url(#${id}w)`} />
          <Line d="M176 452H226M184 462H216M168 472H230" color={LIGHT} width={2} opacity=".55" />
          <Line d="M20 456H74M262 462H330M96 474H140" color="#7ea4bf" width={1.5} opacity=".6" />
        </g>
      ) : (
        <path d="M236 452Q240 470 214 486H282Q276 466 256 450Z" fill={house.lit ? '#2b3f4c' : '#c9b78f'} />
      )}
      {wet && <Line data-part="rain" d={RAIN} color="#cfe2f0" width={1} opacity=".33" />}
    </Drawing>
  )
})
