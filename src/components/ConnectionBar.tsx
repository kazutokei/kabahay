import { Signal, SignalLow, WifiOff } from 'lucide-react'
import { useConnection } from '@/lib/connection'
import { useOfflineReady } from '@/lib/offline-ready'
import { useSettings } from '@/lib/settings'

const ICONS = { online: Signal, weak: SignalLow, offline: WifiOff }

export function ConnectionBar() {
  const { t } = useSettings()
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
      {offlineReady && <span className="ml-auto">{t('conn.ready')}</span>}
    </div>
  )
}
