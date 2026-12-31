import type { Metadata } from 'next'
import { SafeView } from '@/components/SafeView'

export const metadata: Metadata = { title: "I'm Safe" }

export default function Page() {
  return <SafeView />
}
