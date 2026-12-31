import { Backpack, ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BAG, useChecklist } from '@/lib/checklist'
import type { T } from '@/lib/i18n'
import { Disclosure } from './Disclosure'

export function Checklist({ t }: { t: T }) {
  const { done, toggle } = useChecklist()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('silong:open-bag', onOpen)
    return () => window.removeEventListener('silong:open-bag', onOpen)
  }, [])

  return (
    <section id="go-bag" className="card">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="go-bag-list"
        onClick={() => setOpen(!open)}
        className="-m-4 block w-[calc(100%+2rem)] rounded-lg p-4 text-left transition-transform duration-150 active:scale-[0.99]"
      >
        <span className="flex items-center gap-2.5">
          <Backpack size={18} className="flex-none text-brand" aria-hidden="true" />
          <span className="h2">{t('bag.title')}</span>
          <span className="ml-auto text-sm font-semibold text-muted tabular-nums">{t('bag.progress', { n: done.length, total: BAG.length })}</span>
          <ChevronDown size={18} className={`flex-none text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
        <span className="mt-3 flex gap-1 lite:hidden" aria-hidden="true">
          {BAG.map((item, i) => (
            <span key={item} className={`h-2 flex-1 rounded-[3px] transition-colors duration-200 ${i < done.length ? 'bg-brand' : 'bg-panel'}`} />
          ))}
        </span>
      </button>
      <Disclosure id="go-bag-list" open={open}>
        <ul className="mt-6 divide-y divide-line">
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
