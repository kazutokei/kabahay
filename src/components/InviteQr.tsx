'use client'
import { useEffect, useRef, useState } from 'react'
import { useSettings } from '@/lib/settings'

/** The invite as a QR code, drawn on this phone so it works with no signal. Always black on white: scanners need it. */
export function InviteQr({ id, invite }: { id: string; invite: string }) {
  const { t } = useSettings()
  const [code, setCode] = useState<{ size: number; path: string } | 'failed' | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    import('qr')
      .then(({ default: encodeQR }) => {
        if (!active) return
        const rows = encodeQR(invite, 'raw', { ecc: 'medium', border: 4 })
        const path = rows.map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')
        setCode({ size: rows.length, path })
      })
      .catch(() => active && setCode('failed'))
    return () => {
      active = false
    }
  }, [invite])

  useEffect(() => {
    // In braces: newer browsers return a promise here, which React would try to run as a cleanup.
    box.current?.scrollIntoView({ block: 'nearest' })
  }, [code])

  return (
    <div ref={box} id={id} className="card grid scroll-mb-28 scroll-mt-24 justify-items-center gap-3 text-center">
      {code === 'failed' ? (
        <p role="alert" className="error">
          {t('circle.qrFailed')}
        </p>
      ) : (
        <div className="aspect-square w-full max-w-72 overflow-hidden rounded-md bg-white">
          {code && (
            <svg role="img" aria-label={t('circle.qrLabel')} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" className="size-full">
              <path d={code.path} fill="#000" />
            </svg>
          )}
        </div>
      )}
      <p className="font-semibold">{t('circle.qrHow')}</p>
      <p className="text-sm text-muted">{t('circle.qrTrust')}</p>
    </div>
  )
}
