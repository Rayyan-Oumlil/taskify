"use client"

import type { ReactNode } from "react"
import { ME, TEAM } from "@/lib/demo/people"
import type { Filters, Sort } from "@/lib/demo/selectors"
import { PRIORITY, STATUS } from "./task-row"

export const NO_FILTER: Filters = { person: "", status: "", priority: "" }

export function TaskFilters({ filters, sort, onFilter, onSort }: { filters: Filters; sort: Sort; onFilter: (filters: Filters) => void; onSort: (sort: Sort) => void }) {
  const set = (name: keyof Filters) => (value: string) => onFilter({ ...filters, [name]: value })
  const labels = (from: Record<string, readonly [string, string]>) => Object.entries(from).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)
  return (
    <div className="grid grid-cols-2 gap-2 px-3.5 pb-3.5 md:flex md:flex-wrap md:px-5">
      <Choice label="Person" value={filters.person} onChange={set("person")}>
        <option value="">Everyone</option>
        {[ME, ...TEAM].map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
      </Choice>
      <Choice label="Status" value={filters.status} onChange={set("status")}><option value="">Any status</option>{labels(STATUS)}</Choice>
      <Choice label="Priority" value={filters.priority} onChange={set("priority")}><option value="">Any priority</option>{labels(PRIORITY)}</Choice>
      <Choice label="Sort by" value={sort} onChange={(value) => onSort(value as Sort)}>
        <option value="due">Due date first</option><option value="priority">High priority first</option><option value="title">Title A to Z</option>
      </Choice>
      {Object.values(filters).some(Boolean) && <button type="button" className="ui-ghost !min-h-10" onClick={() => onFilter(NO_FILTER)}>Clear filters</button>}
    </div>
  )
}

function Choice({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return <select className={`ui-field md:!w-auto ${value && label !== "Sort by" ? "!border-blue-600 text-blue-700" : ""}`} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
}
