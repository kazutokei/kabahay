'use client'
import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useSettings } from '@/lib/settings'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectGroup {
  label: string
  options: SelectOption[]
}

interface Props {
  id: string
  value: string
  onChange(value: string): void
  options?: SelectOption[]
  groups?: SelectGroup[]
  allLabel?: string
  placement?: 'down' | 'up'
}

/**
 * Accessible select with an Apple-like animated popover menu.
 * Falls back to a native <select> in Ultra-Lite to keep interactions instant.
 */
export function SelectMenu({ id, value, onChange, options, groups, allLabel, placement = 'down' }: Props) {
  const { settings } = useSettings()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const flat = useMemo<SelectOption[]>(() => {
    const out: SelectOption[] = []
    if (allLabel !== undefined) out.push({ value: '', label: allLabel })
    if (options) out.push(...options)
    if (groups) {
      for (const g of groups) out.push(...g.options)
    }
    return out
  }, [allLabel, options, groups])

  const selectedIndex = flat.findIndex((o) => o.value === value)
  const current = flat[selectedIndex] ?? flat[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open || active < 0) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  if (settings.lite) {
    return (
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {groups?.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    )
  }

  const openMenu = (startIndex?: number) => {
    setActive(startIndex ?? Math.max(0, selectedIndex))
    setOpen(true)
  }

  const pick = (v: string) => {
    onChange(v)
    setOpen(false)
    document.getElementById(id)?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (flat.length === 0) return
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        openMenu(selectedIndex >= 0 ? selectedIndex : 0)
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % flat.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + flat.length) % flat.length)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(flat.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (active >= 0 && flat[active]) pick(flat[active].value)
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  let runningIndex = 0
  const renderOption = (o: SelectOption) => {
    const idx = runningIndex++
    const selected = o.value === value
    const isActive = idx === active
    return (
      <div
        key={`${idx}-${o.value}`}
        id={`${listId}-opt-${idx}`}
        data-idx={idx}
        data-value={o.value}
        data-active={isActive}
        role="option"
        aria-selected={selected}
        className="popover-item cursor-pointer select-none"
        onMouseEnter={() => setActive(idx)}
        onMouseDown={(e) => {
          // Keep focus from flickering away before click fires.
          e.preventDefault()
        }}
        onClick={() => pick(o.value)}
      >
        <span className="min-w-0 truncate">{o.label}</span>
        <Check
          size={16}
          strokeWidth={2.25}
          aria-hidden="true"
          className={`flex-none text-brand transition-[opacity,transform] duration-150 ${selected ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}
        />
      </div>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`field flex items-center justify-between gap-2 text-left active:scale-[0.99] ${open ? 'border-brand' : ''}`}
      >
        <span className="min-w-0 flex-1 truncate">{current?.label ?? ''}</span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`flex-none text-muted transition-transform duration-200 ${open ? 'rotate-180 text-brand' : ''}`}
        />
      </button>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-hidden={!open}
        data-open={open}
        className={`popover ${placement === 'up' ? 'popover-up' : ''}`}
      >
        {allLabel !== undefined && renderOption({ value: '', label: allLabel })}
        {options?.map(renderOption)}
        {groups?.map((g) => (
          <div key={g.label} role="group" aria-label={g.label}>
            <div role="presentation" className="px-2.5 pt-2 pb-1 text-xs font-semibold text-muted">
              {g.label}
            </div>
            {g.options.map(renderOption)}
          </div>
        ))}
      </div>
    </div>
  )
}
