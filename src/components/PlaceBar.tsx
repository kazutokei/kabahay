'use client'
import { useState } from 'react'
import { placeName } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'

/** Selected barangay, with a prompt until the person picks their own. */
export function PlaceBar() {
  const { settings, update, t, barangay } = useSettings()
  const [editing, setEditing] = useState(false)
  const choosing = editing || !settings.barangayChosen
  const choose = (barangayId: string) => {
    update({ barangayId, barangayChosen: true })
    setEditing(false)
  }
  if (!choosing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold">{placeName(barangay)}</h1>
        <button type="button" className="link" onClick={() => setEditing(true)}>
          {t('place.change')}
        </button>
      </div>
    )
  }
  return (
    <div className="panel bg-panel">
      <h1 className="text-lg font-bold">
        <label htmlFor="place">{t('place.choose')}</label>
      </h1>
      <p className="mb-2 text-muted">{t('place.chooseHelp', { place: placeName(barangay) })}</p>
      <div className="flex gap-2">
        <BarangaySelect id="place" value={settings.barangayId} onChange={choose} />
        <button type="button" className="btn" onClick={() => choose(settings.barangayId)}>
          OK
        </button>
      </div>
    </div>
  )
}
