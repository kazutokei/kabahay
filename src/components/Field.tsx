import type { ReactNode } from 'react'

/** A labeled input. Point the control's aria-describedby at `${id}-error`. */
export function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children}
      <p id={`${id}-error`} className="error">
        {error}
      </p>
    </div>
  )
}
