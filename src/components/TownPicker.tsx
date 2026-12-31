'use client'
import { LocateFixed } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { useLocate } from '@/lib/locate'
import { findTown, nearestTowns, searchTowns, type Town } from '@/lib/places'
import { useSettings } from '@/lib/settings'

/**
 * Type a city or town, or let the phone suggest the nearest ones. Works with no signal: the list is in the app, and the
 * phone's location is compared with it here and never sent. The person always picks, because the nearest town center is
 * not always the town you live in.
 */
export function TownPicker({ id, value, onChange, invalid }: { id: string; value: string; onChange(id: string): void; invalid?: boolean }) {
  const { t } = useSettings()
  const listId = useId()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  /** Null when nothing is being typed, so the chosen town shows. */
  const [typed, setTyped] = useState<string | null>(null)
  const [near, setNear] = useState<{ town: Town; km: number }[] | null>(null)
  const [active, setActive] = useState(0)
  const { state, locate } = useLocate((at) => {
    setTyped(null)
    setActive(0)
    setNear(nearestTowns(at))
    input.current?.focus()
  })

  const options: { town: Town; km?: number }[] = near ?? (typed ? searchTowns(typed).map((town) => ({ town })) : [])
  const open = options.length > 0
  const nothing = !near && !!typed?.trim() && !open

  const close = () => {
    setTyped(null)
    setNear(null)
  }
  const pick = (town: Town) => {
    onChange(town.id)
    close()
  }
  const move = (to: number) => {
    const next = (to + options.length) % options.length
    setActive(next)
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (open || typed !== null)) {
      e.stopPropagation()
      return close()
    }
    if (!open) return
    if (e.key === 'ArrowDown') move(active + 1)
    else if (e.key === 'ArrowUp') move(active - 1)
    else if (e.key === 'Enter') pick(options[active].town)
    else return
    e.preventDefault()
  }

  return (
    <div ref={root} onBlur={(e) => !root.current?.contains(e.relatedTarget) && close()}>
      <input
        ref={input}
        id={id}
        className="field"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={`${id}-error`}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={t('town.type')}
        value={typed ?? findTown(value)?.id ?? ''}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setNear(null)
          setActive(0)
          setTyped(e.target.value)
        }}
        onKeyDown={onKeyDown}
      />
      {near && <p className="mt-2 text-sm font-semibold">{t('town.near')}</p>}
      <ul id={listId} role="listbox" aria-label={t('town.label')} hidden={!open} className="mt-1.5 max-h-60 overflow-y-auto overscroll-contain rounded-[12px] border border-line bg-card p-1.5">
        {options.map(({ town, km }, i) => (
          <li
            key={town.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={town.id === value}
            data-active={i === active}
            data-value={town.id}
            className="popover-item cursor-pointer"
            // Keeps the keyboard in the box, so the list does not close before the tap counts.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(town)}
          >
            <span className="min-w-0 leading-snug">
              <span className="font-semibold">{town.name}</span>, {town.province}
            </span>
            {km !== undefined && <span className="flex-none text-sm text-muted tabular-nums">{km < 10 ? km.toFixed(1) : Math.round(km)} km</span>}
          </li>
        ))}
      </ul>
      <p role="status" className={nothing ? 'mt-1.5 text-sm' : 'sr-only'}>
        {nothing ? t('town.none') : ''}
      </p>
      {!near && (
        <button type="button" className="btn btn-line mt-2 w-full" disabled={state === 'asking'} onClick={locate}>
          <LocateFixed size={18} aria-hidden="true" />
          {t(state === 'asking' ? 'app.loading' : 'shelter.gps')}
        </button>
      )}
      {state === 'failed' && (
        <p role="alert" className="error">
          {t('town.gpsFailed')}
        </p>
      )}
    </div>
  )
}
