import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { BAG, useChecklist } from '@/lib/checklist'
import { DEMO_SIGNAL } from '@/lib/demo'
import type { T } from '@/lib/i18n'
import { nextHours, type Forecast } from '@/lib/weather'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col justify-between border-l border-line pl-3 first:border-l-0 first:pl-0">
      <dt className="text-sm leading-tight text-muted">{label}</dt>
      <dd className="title mt-1 text-[1.75rem] tabular-nums">{children}</dd>
    </div>
  )
}
const Unit = ({ children }: { children: string }) => <span className="font-body text-sm font-medium text-muted"> {children}</span>

/** Opens the go-bag list and moves to it. */
function openBag() {
  const list = document.getElementById('go-bag') as HTMLDetailsElement | null
  if (list) list.open = true
}

/** Three numbers. `forecast` is left out when it cannot be trusted to cover the next hours. */
export function Facts({ forecast, now, demo, t }: { forecast: Forecast | null; now: number; demo: boolean; t: T }) {
  const { done } = useChecklist()
  const unknown = (
    <>
      <span aria-hidden="true">&ndash;</span>
      <span className="sr-only">{t('rain.unknown')}</span>
    </>
  )
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6rem),1fr))] gap-2">
      {demo ? (
        <Fact label={t('wind.signal')}>{DEMO_SIGNAL}</Fact>
      ) : (
        <Fact label={t('rain.fact')}>
          {forecast ? (
            <>
              {Math.round(Math.max(...nextHours(forecast, now, 3).map((h) => h.rainMm)) * 10) / 10}
              <Unit>mm/h</Unit>
            </>
          ) : (
            unknown
          )}
        </Fact>
      )}
      <Fact label={t('wind.title')}>
        {forecast ? (
          <>
            {Math.round(forecast.windKph)}
            <Unit>km/h</Unit>
          </>
        ) : (
          unknown
        )}
      </Fact>
      <Fact label={t('bag.title')}>
        <a
          href="#go-bag"
          onClick={openBag}
          aria-label={`${t('bag.title')}: ${done.length}/${BAG.length}`}
          className="-my-2 inline-flex min-h-11 items-center gap-0.5"
        >
          {done.length}/{BAG.length}
          <ChevronDown size={18} className="flex-none text-brand" aria-hidden="true" />
        </a>
      </Fact>
    </dl>
  )
}
