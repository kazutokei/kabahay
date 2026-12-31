import type { LucideIcon } from 'lucide-react'

interface Props<V extends string> {
  name: string
  legend: string
  hideLegend?: boolean
  options: { value: V; label: string; Icon?: LucideIcon }[]
  value: V
  onChange(value: V): void
}

/** Pick one from a short group of options. Wraps cleanly so nothing hides offscreen on narrow phones. */
export function Chips<V extends string>({ name, legend, hideLegend, options, value, onChange }: Props<V>) {
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 text-sm font-semibold'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value: v, label, Icon }) => (
          <label key={v} className="pick chip">
            <input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} />
            {Icon && <Icon size={16} aria-hidden="true" />}
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
