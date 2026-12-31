import { BARANGAYS, CITIES } from '@/lib/places'
import { SelectMenu } from './SelectMenu'

const GROUPS = CITIES.map((city) => ({
  label: city,
  options: BARANGAYS.filter((b) => b.city === city).map((b) => ({
    value: b.id,
    label: `${b.name}, ${city}`,
  })),
}))

export function BarangaySelect(props: { id: string; value: string; onChange(id: string): void; allLabel?: string; placement?: 'up' | 'down' }) {
  return <SelectMenu id={props.id} value={props.value} onChange={props.onChange} groups={GROUPS} allLabel={props.allLabel} placement={props.placement} />
}
