import type { ReactNode } from 'react'
import type { SkyColors } from '@/lib/sky'
import { Call911 } from './Call911'
import { Logo } from './Logo'

export const BAR_NAME = 'title head-text min-w-0 flex-1 text-left'

/** Logo and 911, in the same places on every screen. Takes the sky's color when it sits on top of a picture. */
export function TopBar({ sky, logo = true, name, children }: { sky?: SkyColors | null; logo?: boolean; name: ReactNode; children?: ReactNode }) {
  const light = sky && !sky.dark
  return (
    <header className={light ? 'text-navy' : 'on-head bg-head text-white'} style={sky ? { backgroundColor: sky.stops[0] } : undefined}>
      <div className="mx-auto flex max-w-5xl items-center gap-[12px] px-[16px] py-[8px]">
        <Logo size={34} className={`flex-none ${logo ? '' : 'invisible'}`} />
        {name}
        {children}
        <Call911 />
      </div>
    </header>
  )
}
