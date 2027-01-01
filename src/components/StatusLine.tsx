import { SignalLow, Signal, WifiOff } from 'lucide-react'
import { useConnection } from '@/lib/connection'
import { useSettings } from '@/lib/settings'

export const SIGNAL_ICONS = { online: Signal, weak: SignalLow, offline: WifiOff }

/** Says something only when the signal is bad. */
export function StatusLine() {
  const { t } = useSettings()
  const { status } = useConnection()
  const Icon = SIGNAL_ICONS[status]
  // The status region is always here, so screen readers announce what appears in it.
  return (
    <div role="status">
      {status !== 'online' && (
        <p data-status-line className="bg-notice text-on-notice">
          <span className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 px-4 py-1.5 text-sm font-semibold">
            <Icon size={16} className="flex-none" aria-hidden="true" />
            {t(`conn.${status}`)}
          </span>
        </p>
      )}
    </div>
  )
}
