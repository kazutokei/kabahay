import { Baby, Banknote, BatteryCharging, BookUser, BriefcaseMedical, ChevronDown, Droplet, Flashlight, IdCard, Megaphone, Shirt, SoapDispenserDroplet, Utensils, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BAG, useChecklist, type BagItem } from '@/lib/checklist'
import type { T } from '@/lib/i18n'
import { Disclosure } from './Disclosure'

const ICON: Record<BagItem, LucideIcon> = {
  water: Droplet, food: Utensils, light: Flashlight, firstaid: BriefcaseMedical, power: BatteryCharging, ids: IdCard,
  cash: Banknote, whistle: Megaphone, clothes: Shirt, hygiene: SoapDispenserDroplet, family: Baby, contacts: BookUser,
}

/** The bag itself: each thing lights up once it is packed. */
export function Checklist({ t }: { t: T }) {
  const { done, toggle } = useChecklist()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('kabahay:open-bag', onOpen)
    return () => window.removeEventListener('kabahay:open-bag', onOpen)
  }, [])

  return (
    <section id="go-bag" className="scroll-mt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="go-bag-list"
        onClick={() => setOpen(!open)}
        className="go-bag"
      >
        <span className="flex items-center gap-2.5">
          <span className="title text-xl">{t('bag.title')}</span>
          <span className="ml-auto font-semibold tabular-nums">{t('bag.progress', { n: done.length, total: BAG.length })}</span>
          <ChevronDown size={20} className={`flex-none transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
        <span className="mt-3 grid grid-cols-6 gap-2 lite:hidden" aria-hidden="true">
          {BAG.map((item) => {
            const Icon = ICON[item]
            return (
              <span key={item} data-packed={done.includes(item) || undefined} className="go-bag-item">
                <Icon size={22} strokeWidth={1.9} />
              </span>
            )
          })}
        </span>
      </button>
      <Disclosure id="go-bag-list" open={open}>
        <ul className="mt-2 divide-y divide-line">
          {BAG.map((item) => (
            <li key={item}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                <input type="checkbox" className="check" checked={done.includes(item)} onChange={(e) => toggle(item, e.target.checked)} />
                {t(`bag.${item}`)}
              </label>
            </li>
          ))}
        </ul>
      </Disclosure>
    </section>
  )
}
