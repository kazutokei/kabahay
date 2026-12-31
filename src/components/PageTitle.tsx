'use client'
import type { Key } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'

export function PageTitle({ k }: { k: Key }) {
  const { t } = useSettings()
  return <h1 className="title text-2xl">{t(k)}</h1>
}
