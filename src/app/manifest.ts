import type { MetadataRoute } from 'next'
import { BASE } from '@/lib/native'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KaBahay: typhoon help that works offline',
    short_name: 'KaBahay',
    description: 'Forecasts, evacuation centers, barangay reports and "I\'m Safe" messages that work offline.',
    start_url: `${BASE}/`,
    display: 'standalone',
    background_color: '#0C1B2E',
    theme_color: '#0C1B2E',
    icons: [
      { src: `${BASE}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${BASE}/icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${BASE}/icons/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
