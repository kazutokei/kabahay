import type { Metadata } from 'next'
import { CheckInForm } from '@/components/CheckInForm'

export const metadata: Metadata = { title: "I'm Safe" }

export default function Page() {
  return <CheckInForm />
}
