import type { Metadata } from 'next'
import { PageTitle } from '@/components/PageTitle'

export const metadata: Metadata = { title: "I'm Safe" }

export default function Page() {
  return <PageTitle k="safe.title" />
}
