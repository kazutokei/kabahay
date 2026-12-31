import { Signal, SignalLow, WifiOff } from 'lucide-react'
import { useConnection } from '@/lib/connection'
import { useNow } from '@/lib/clock'
import { useForecast } from '@/lib/forecast-store'
import { useOfflineReady } from '@/lib/offline-ready'
import { useReports } from '@/lib/report-store'
import { useSettings } from '@/lib/settings'
import { ageText } from '@/lib/time'

const ICONS = { online: Signal, weak: SignalLow, offline: WifiOff }

export function ConnectionBar() {
  const { settings, t } = useSettings()
  const { forecast } = useForecast()
  const { queued } = useReports()
  const now = useNow()
  const { status } = useConnection()
  const offlineReady = useOfflineReady()
  const Icon = ICONS[status]
  const label = t(`conn.${status}`)
  const items: { key: string; text: string; strong?: boolean }[] = []
  if (settings.mode === 'live' && forecast && now > 0) {
    items.push({ key: 'wx', text: t('wx.updated', { age: ageText(t, forecast.fetchedAt, now) }) })
  }
  if (queued > 0) items.push({ key: 'q', text: t('conn.queued', { n: queued }), strong: true })
  if (offlineReady) items.push({ key: 'ready', text: t('conn.ready') })

  return (
    <div data-tour="conn" className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-2.5 pb-2 text-xs sm:text-sm">
      <span role="status" aria-label={label} className="inline-flex items-center gap-1.5 font-semibold text-white">
        <Icon size={16} aria-hidden="true" />
        {label}
      </span>
      {items.map((item) => (
        <span key={item.key} className="inline-flex items-center gap-2.5">
          <span aria-hidden="true" className="text-white/40">
            &middot;
          </span>
          <span className={item.strong ? 'font-semibold text-white' : 'text-white/80'}>{item.text}</span>
        </span>
      ))}
    </div>
  )
}
