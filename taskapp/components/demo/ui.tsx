import type { ReactNode } from "react"
import { personById } from "@/lib/demo/people"

export function Avatar({ id }: { id: string }) {
  const person = personById(id)
  return (
    <span
      role="img"
      aria-label={person.name}
      title={person.name}
      className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold"
      style={{ background: person.bg, color: person.fg }}
    >
      {person.initials}
    </span>
  )
}

export function PageTitle({ title, sub, action }: { title: string; sub: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h1 className="text-[23px] font-bold md:text-[28px]">{title}</h1>
        <p className="mt-1 text-[15px] text-gray-600">{sub}</p>
      </div>
      {action}
    </div>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 self-start overflow-x-auto rounded-lg bg-gray-100 p-1">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium ${key === value ? "bg-white shadow-sm" : "text-gray-600"}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function FilterNote({ text, onClear, children }: { text: string; onClear: () => void; children?: ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-3 text-gray-600">
      {text}
      <button type="button" className="ui-ghost" onClick={onClear}>Show all</button>
      {children}
    </p>
  )
}
