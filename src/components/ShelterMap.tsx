'use client'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import type { LatLng } from '@/lib/places'
import type { NearShelter } from '@/lib/shelters'

interface Props {
  shelters: NearShelter[]
  from: LatLng
  label: string
  describe(s: NearShelter): string
}

/** Loaded only after "Show map". Importing this file pulls in Leaflet. */
export default function ShelterMap({ shelters, from, label, describe }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const pins = useRef<L.LayerGroup>(null)

  useEffect(() => {
    const m = L.map(box.current!)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    pins.current = L.layerGroup().addTo(m)
    map.current = m
    return () => void m.remove()
  }, [])

  // Close in on the barangay, but always with its nearest center in view.
  const nearest = shelters[0]
  useEffect(() => void map.current?.fitBounds(L.latLngBounds([[from.lat, from.lng], [nearest.lat, nearest.lng]]), { padding: [40, 40], maxZoom: 14 }), [from, nearest])

  useEffect(() => {
    pins.current?.clearLayers()
    for (const s of shelters) {
      const text = document.createElement('span')
      text.textContent = describe(s)
      L.circleMarker([s.lat, s.lng], { radius: 14, color: '#fff', weight: 2, fillColor: '#1b469d', fillOpacity: 1 })
        .bindPopup(text)
        .addTo(pins.current!)
    }
  }, [shelters, describe])

  return <div ref={box} role="region" aria-label={label} className="isolate z-0 h-80 rounded-lg border border-line" />
}
