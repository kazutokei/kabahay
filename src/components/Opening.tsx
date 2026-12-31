import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Logo } from './Logo'

export const MARK = 'short:size-14'
export const NAME = 'title text-[min(2.75rem,12vw)]'
/** The brand line, "far or near, one home". The same in every language, like the name. */
export const BRAND_LINE = 'Malayo man o malapit, magkaBahay.'

/** The name finishes the brand line: mag + KaBahay. Yellow is the line, white is the name. */
export function BrandLine({ name }: { name: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="brand-line title mt-2 w-fit text-lg text-[#ffc24a]">
        Malayo man o malapit,
      </div>
      <div className="-mt-0.5 flex w-fit">
        <span aria-hidden="true" className={`brand-line ${NAME} text-[#ffc24a]`}>
          mag
        </span>
        {name}
      </div>
    </>
  )
}

/**
 * Lights around the screen, far (small) and near (large): across in vw, down in svh, size in px.
 * They leave in this order.
 */
const LIGHTS = [
  [-38, -26, 10], [30, 38, 34], [41, -12, 14], [-30, 22, 24], [12, -36, 7], [-44, 44, 40], [44, 16, 9], [-14, 34, 12], [22, -24, 18],
]
// Each light leaves two fainter copies just behind it.
const TRAIL = [0, 1, 2]
const RAIN = Array.from({ length: 60 }, (_, i) => `M${(i * 97) % 400} ${(i * 61) % 800}l-7 26`).join('')

/**
 * The first thing anyone sees is the brand line, acted out: in the rain, lights far and near fly together into one lamp,
 * a roof lands over it, the rain stops, and the light spreads until it shows the house. Any tap or key skips it.
 */
export function Opening({ to, sky, onDone }: { to: RefObject<HTMLElement | null>; sky: string; onDone(): void }) {
  const all = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)

  // Start centered in the middle of the screen and end exactly on the real ones.
  useLayoutEffect(() => {
    const end = to.current!.getBoundingClientRect()
    const own = mark.current!
    const scale = Math.min(1.3, (window.innerWidth - 40) / own.offsetWidth)
    const left = (window.innerWidth - own.offsetWidth * scale) / 2
    const top = window.innerHeight * 0.42 - (own.offsetHeight * scale) / 2
    own.style.left = `${end.left}px`
    own.style.top = `${end.top}px`
    own.style.setProperty('--from', `translate(${left - end.left}px, ${top - end.top}px) scale(${scale})`)
    const logo = own.querySelector('svg')!
    const name = own.querySelector<HTMLElement>('.opening-name')!
    const size = logo.clientWidth
    const middle = (own.offsetWidth - size) / 2
    logo.style.setProperty('--middle', `${middle}px`)
    // The name is alone at first, so it starts centered and then makes room for the line.
    name.style.setProperty('--middle', `${(own.offsetWidth - name.offsetWidth) / 2 - name.offsetLeft}px`)
    // The light sits at 29, 47 of the logo's 64 by 64 drawing.
    all.current!.style.setProperty('--x', `${left + (middle + (size * 29) / 64) * scale}px`)
    all.current!.style.setProperty('--y', `${top + ((size * 47) / 64) * scale}px`)
  }, [to])

  useEffect(() => {
    window.addEventListener('keydown', onDone)
    window.addEventListener('resize', onDone)
    return () => {
      window.removeEventListener('keydown', onDone)
      window.removeEventListener('resize', onDone)
    }
  }, [onDone])

  return (
    <div ref={all} className="opening" aria-hidden="true" onPointerDown={onDone}>
      <div className="opening-dark" style={{ '--sky': sky } as CSSProperties} />
      <svg className="opening-rain" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <g stroke="#9db8cf" strokeWidth="1.5" strokeLinecap="round">
          <path d={RAIN} />
          <path d={RAIN} transform="translate(0 -800)" />
        </g>
      </svg>
      <div className="opening-ring" />
      {LIGHTS.flatMap(([x, y, size], i) =>
        TRAIL.map((n) => (
          <i
            key={`${i}-${n}`}
            className="opening-light"
            style={{ '--dx': `${x}vw`, '--dy': `${y}svh`, '--size': `${size}px`, '--i': i, '--n': n } as CSSProperties}
          >
            <b />
          </i>
        )),
      )}
      <div ref={mark} className="opening-mark" onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}>
        <Logo size={76} className={MARK} />
        <BrandLine name={<span className={`opening-name ${NAME}`}>KaBahay</span>} />
      </div>
    </div>
  )
}
