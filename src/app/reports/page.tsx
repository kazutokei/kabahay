import type { Metadata } from 'next'
import { PageTitle } from '@/components/PageTitle'

export const metadata: Metadata = { title: "Reports" }

export default function Page() {
  return <PageTitle k="report.title" />
}
