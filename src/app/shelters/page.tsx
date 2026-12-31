import type { Metadata } from 'next'
import { PageTitle } from '@/components/PageTitle'

export const metadata: Metadata = { title: "Shelters" }

export default function Page() {
  return <PageTitle k="shelter.title" />
}
