import type { LucideIcon } from 'lucide-react'

interface Props<V extends string> {
  name: string
  legend: string
  hideLegend?: boolean
  options: { value: V; label: string; Icon?: LucideIcon }[]
  /** null when nothing is chosen yet. */
  value: V | null
  error?: string
  onChange(value: V): void
}

/** Pick one from a short group of options. Wraps cleanly so nothing hides offscreen on narrow phones. */
export function Chips<V extends string>({ name, legend, hideLegend, options, value, error, onChange }: Props<V>) {
  return (
    <fieldset className="min-w-0" aria-describedby={error && `${name}-error`}>
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 text-sm font-semibold'}>{legend}</legend>
      {error && (
        <p id={`${name}-error`} role="alert" className="error mb-1.5">
          {error}
        </p>
      )}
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
