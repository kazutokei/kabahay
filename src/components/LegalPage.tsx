'use client'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useSettings } from '@/lib/settings'

export function LegalPage({ children }: { children: ReactNode }) {
  const { t } = useSettings()
  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link href="/" className="link gap-1.5">
        <ArrowLeft size={18} aria-hidden="true" />
        {t('legal.back')}
      </Link>
      <article lang="en" className="card legal mt-1">
        {children}
      </article>
    </div>
  )
}
