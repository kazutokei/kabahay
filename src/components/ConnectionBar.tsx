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
  return (
    <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 px-4 pt-1 pb-2 text-sm">
      <span role="status" aria-label={label} className="inline-flex items-center gap-1.5 font-semibold">
        <Icon size={16} aria-hidden="true" />
        {label}
      </span>
      {settings.mode === 'live' && forecast && now > 0 && (
        <span>{t('wx.updated', { age: ageText(t, forecast.fetchedAt, now) })}</span>
      )}
      {queued > 0 && <span className="font-semibold">{t('conn.queued', { n: queued })}</span>}
      {offlineReady && <span className="ml-auto">{t('conn.ready')}</span>}
    </div>
  )
}
