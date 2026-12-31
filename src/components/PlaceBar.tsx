import { useState } from 'react'
import { placeName } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'

/** Selected barangay, with a prompt until the person picks their own. Sits in the header. */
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
      <div className="flex items-end justify-between gap-3">
        <h1 aria-label={placeName(barangay)}>
          <span className="title block text-[1.625rem] sm:text-[1.75rem]">{barangay.name}</span>
          <span className="text-sm font-medium text-white/85">{barangay.city}</span>
        </h1>
        <button
          type="button"
          className="min-h-11 rounded-md border border-white/30 bg-white/10 px-3.5 text-sm font-semibold hover:bg-white/20"
          onClick={() => setEditing(true)}
        >
          {t('place.change')}
        </button>
      </div>
    )
  }
  return (
    <div className="pb-2">
      <h1 className="title text-xl sm:text-2xl">
        <label htmlFor="place">{t('place.choose')}</label>
      </h1>
      <p className="mt-1 mb-3 text-sm text-white/85">{t('place.chooseHelp', { place: placeName(barangay) })}</p>
      <div className="flex gap-2">
        <BarangaySelect id="place" value={settings.barangayId} onChange={choose} />
        <button type="button" className="btn btn-card shrink-0" onClick={() => choose(settings.barangayId)}>
          OK
        </button>
      </div>
    </div>
  )
}
