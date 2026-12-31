import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Shell } from '@/components/Shell'
import { EARLY_INPUT } from '@/lib/early-input'
import { BASE } from '@/lib/native'
import { LEGAL_VERSION, SETTINGS_KEY } from '@/lib/settings-key'
import './globals.css'

const TITLE = 'KaBahay: typhoon help that works offline'
const DESCRIPTION =
  'Rain forecast, evacuation centers, barangay reports and "I\'m Safe" messages for the Philippines. Works offline, in English, Taglish and Bisaya.'

export const metadata: Metadata = {
  title: { default: TITLE, template: '%s | KaBahay' },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: 'KaBahay' },
  icons: { icon: `${BASE}/icons/icon.svg`, apple: `${BASE}/icons/apple-180.png` },
  formatDetection: { telephone: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0C1B2E' }

// data-new keeps the app hidden until the setup screen is ready.
// Applies saved theme, Ultra-Lite and language before first paint, so nothing flashes.
const EARLY = `try{var s=JSON.parse(localStorage.getItem('${SETTINGS_KEY}')||'{}'),r=document.documentElement;if(s.theme==='dark'||(s.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))r.dataset.theme='dark';if(s.lite===true)r.setAttribute('data-lite','');if(s.agreed!=='${LEGAL_VERSION}')r.setAttribute('data-new','');r.lang={taglish:'fil',bisaya:'ceb'}[s.lang]||'en'}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_INPUT + EARLY }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}
