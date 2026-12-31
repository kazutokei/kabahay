export function Toggle(props: { label: string; help: string; on: boolean; onChange(on: boolean): void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-semibold">{props.label}</span>
        <span className="block text-sm text-muted">{props.help}</span>
      </span>
      <input
        type="checkbox"
        checked={props.on}
        onChange={(e) => props.onChange(e.target.checked)}
        className="size-6 flex-none accent-brand"
      />
    </label>
  )
}
