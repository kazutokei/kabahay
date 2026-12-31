import type { Metadata } from 'next'
import { SheltersView } from '@/components/SheltersView'

export const metadata: Metadata = { title: 'Shelters' }

export default function Page() {
  return <SheltersView />
}
