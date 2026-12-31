import { BAG, useChecklist } from '@/lib/checklist'
import type { T } from '@/lib/i18n'

export function Checklist({ t }: { t: T }) {
  const { done, toggle } = useChecklist()
  return (
    <section aria-labelledby="bag">
      <div className="mb-1 flex justify-between font-bold">
        <h2 id="bag">{t('bag.title')}</h2>
        <span>{t('bag.progress', { n: done.length, total: BAG.length })}</span>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {BAG.map((item) => (
          <li key={item}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
              <input
                type="checkbox"
                className="size-6 flex-none accent-brand"
                checked={done.includes(item)}
                onChange={(e) => toggle(item, e.target.checked)}
              />
              {t(`bag.${item}`)}
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}
