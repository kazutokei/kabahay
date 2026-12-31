import type { ReactNode } from 'react'

/** Smooth Apple-like reveal wrapper. Unmounts when closed so hidden controls never duplicate labels or tab stops. */
export function Disclosure({
  id,
  open,
  className = '',
  children,
}: {
  id?: string
  open: boolean
  className?: string
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div id={id} data-open="true" className={`reveal ${className}`}>
      {children}
    </div>
  )
}
