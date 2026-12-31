import type { ReactNode } from 'react'
import type { SkyColors } from '@/lib/sky'
import { Call911 } from './Call911'
import { Logo } from './Logo'

export const BAR_NAME = 'title head-text min-w-0 flex-1 text-left'

interface Props {
  sky?: SkyColors | null
  /** Only beside the name KaBahay. Next to a page name it reads as that page's icon. */
  logo?: boolean
  name: ReactNode
  /** A second line, under the bar. */
  below?: ReactNode
  children?: ReactNode
}

/** 911 is in the same place on every screen. Takes the sky's color when it sits on top of a picture. */
export function TopBar({ sky, logo = true, name, below, children }: Props) {
  const light = sky && !sky.dark
  return (
    <header className={light ? 'text-navy' : 'on-head bg-head text-white'} style={sky ? { backgroundColor: sky.stops[0] } : undefined}>
      <div className="mx-auto flex max-w-5xl items-center gap-[12px] px-[16px] py-[8px]">
        {logo && <Logo size={34} className="flex-none" />}
        {name}
        {children}
        <Call911 />
      </div>
      {below && <div className="mx-auto max-w-5xl px-4">{below}</div>}
    </header>
  )
}
