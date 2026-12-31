'use client'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { parseCircleInvite, type CircleInvite } from '@/lib/circle-crypto'
import { useSettings } from '@/lib/settings'

const EVERY_MS = 150
/** Enough detail to read an invite, and still quick on an old phone. */
const MAX_SIDE = 960

export type ScanProblem = 'camBlocked' | 'camFailed'

interface Props {
  onFound(invite: CircleInvite): void
  onClose(problem?: ScanProblem): void
}

/** Reads an invite with the camera. Pictures never leave this component, and the camera stops when it closes. */
export function ScanInvite({ onFound, onClose }: Props) {
  const { t } = useSettings()
  const [wrong, setWrong] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const found = useEffectEvent(onFound)
  const close = useEffectEvent(onClose)

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    let stream: MediaStream | undefined
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const off = () => stream?.getTracks().forEach((track) => track.stop())
    // Only once the camera is on: the phone's own permission question may also hide the page.
    const hidden = () => stream && document.visibilityState === 'hidden' && close()

    const start = async () => {
      try {
        const reader = import('qr/decode.js')
        reader.catch(() => {}) // reported below, after the camera has answered
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } })
        if (!active) return off()
        const { default: decodeQR } = await reader
        const el = video.current
        if (!active || !el || !ctx) return off()
        el.srcObject = stream
        await el.play()

        const look = () => {
          if (!active) return
          timer = setTimeout(look, EVERY_MS)
          const scale = Math.min(1, MAX_SIDE / Math.max(el.videoWidth, el.videoHeight))
          const width = Math.round(el.videoWidth * scale)
          const height = Math.round(el.videoHeight * scale)
          if (!width || !height) return
          if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
          ctx.drawImage(el, 0, 0, width, height)
          let text: string
          try {
            text = decodeQR(ctx.getImageData(0, 0, width, height))
          } catch {
            return // no QR code in this picture
          }
          const invite = parseCircleInvite(text)
          if (!invite) return setWrong(true)
          navigator.vibrate?.(60)
          found(invite)
        }
        look()
      } catch (e) {
        off()
        if (active) close(e instanceof DOMException && e.name === 'NotAllowedError' ? 'camBlocked' : 'camFailed')
      }
    }

    void start()
    cancel.current?.focus()
    document.addEventListener('visibilitychange', hidden)
    return () => {
      active = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hidden)
      off()
    }
  }, [])

  return (
    <div className="grid gap-3">
      <p id="scan-how">{t('circle.scanHow')}</p>
      <video ref={video} muted playsInline aria-label={t('circle.scanView')} className="aspect-square w-full max-w-80 justify-self-center rounded-md bg-black object-cover" />
      <p role="status" className={wrong ? 'error' : 'sr-only'}>
        {wrong && t('circle.notInvite')}
      </p>
      <button ref={cancel} type="button" aria-describedby="scan-how" className="btn btn-outline" onClick={() => onClose()}>
        {t('report.cancel')}
      </button>
    </div>
  )
}
