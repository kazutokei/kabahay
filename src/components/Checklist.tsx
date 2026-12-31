import { Backpack, ChevronDown } from 'lucide-react'
import { BAG, useChecklist } from '@/lib/checklist'
import type { T } from '@/lib/i18n'

export function Checklist({ t }: { t: T }) {
  const { done, toggle } = useChecklist()
  return (
    <details id="go-bag" className="card group">
      <summary className="-m-4 block list-none rounded-lg p-4 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          <Backpack size={20} className="flex-none text-brand" aria-hidden="true" />
          <span className="h2">{t('bag.title')}</span>
          <span className="ml-auto text-sm font-semibold text-muted tabular-nums">{t('bag.progress', { n: done.length, total: BAG.length })}</span>
          <ChevronDown size={20} className="flex-none text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </span>
        <span className="mt-3 flex gap-1 lite:hidden" aria-hidden="true">
          {BAG.map((item, i) => (
            <span key={item} className={`h-2 flex-1 rounded-[3px] ${i < done.length ? 'bg-brand' : 'bg-panel'}`} />
          ))}
        </span>
      </summary>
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
    </details>
  )
}
