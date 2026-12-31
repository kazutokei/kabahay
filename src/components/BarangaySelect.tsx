import { BARANGAYS, CITIES } from '@/lib/places'

export function BarangaySelect(props: { id: string; value: string; onChange(id: string): void; allLabel?: string }) {
  return (
    <select id={props.id} className="field" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
      {props.allLabel && <option value="">{props.allLabel}</option>}
      {CITIES.map((city) => (
        <optgroup key={city} label={city}>
          {BARANGAYS.filter((b) => b.city === city).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}, {city}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
