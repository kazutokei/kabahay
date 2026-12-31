import { useConnection } from '@/lib/connection'
import { useNow } from '@/lib/clock'
import { useForecast } from '@/lib/forecast-store'
import { useOfflineReady } from '@/lib/offline-ready'
import { useSettings } from '@/lib/settings'
import { ageText } from '@/lib/time'
import { SIGNAL_ICONS } from './StatusLine'

/** Signal, how old the forecast is, and whether the app can open offline. Shown on Home. */
export function ConnectionBar() {
  const { settings, t } = useSettings()
  const { forecast } = useForecast()
  const now = useNow()
  const { status } = useConnection()
  const offlineReady = useOfflineReady()
  const Icon = SIGNAL_ICONS[status]
  const live = settings.mode === 'live' && forecast && now > 0
  return (
    <p data-tour="conn" className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
      <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
        <Icon size={16} aria-hidden="true" />
        {t(`conn.${status}`)}
      </span>
      {live && <span>&middot; {t('wx.updated', { age: ageText(t, forecast.fetchedAt, now) })}</span>}
      {offlineReady && <span>&middot; {t('conn.ready')}</span>}
    </p>
  )
}
