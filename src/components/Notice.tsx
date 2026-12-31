import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

/** Something true about this whole page that people must know before trusting it. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-notice-line/50 bg-notice px-3.5 py-2.5 text-sm text-on-notice">
      <Info size={18} className="mt-0.5 flex-none" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
