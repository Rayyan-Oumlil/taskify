"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { isSaving } from "@/lib/demo/api"
import { ME, TEAM } from "@/lib/demo/people"
import { useStore } from "./store"

/** Always shown on a wide screen; on a phone it opens as a second row of the header. */
export function Search({ open: shown, onDone }: { open: boolean; onDone: () => void }) {
  const { state } = useStore()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const match = (text: string) => text.toLowerCase().includes(needle)
  const results = needle
    ? [
        ...state.tasks.filter((t) => !isSaving(t) && match(t.title)).map((t) => ({ kind: "Task", name: t.title, href: `/tasks?task=${t.id}` })),
        ...state.projects.filter((p) => match(p.name)).map((p) => ({ kind: "Project", name: p.name, href: `/tasks?project=${p.id}` })),
        ...[ME, ...TEAM].filter((p) => match(p.name)).map((p) => ({ kind: "Person", name: p.name, href: `/people?person=${p.id}` })),
        ...state.docs.filter((d) => match(d.name)).map((d) => ({ kind: "File", name: d.name, href: `/documents?doc=${d.id}` })),
      ].slice(0, 8)
    : []

  const open = (href: string) => {
    setQuery("")
    onDone()
    router.push(href)
  }

  return (
    <form role="search" className={`relative order-last w-full md:order-none md:ml-auto md:block md:max-w-[280px] ${shown ? "" : "hidden"}`} onSubmit={(event) => {
      event.preventDefault()
      if (results[0]) open(results[0].href)
    }}>
      <input
        className="ui-field"
        aria-label="Search tasks, people, files"
        placeholder="Search tasks, people, files"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setQuery("")}
      />
      {needle && (
        <ul className="ui-card absolute inset-x-0 top-12 z-20 overflow-hidden py-1 shadow-lg">
          {results.length === 0 && <li className="px-3 py-2 text-gray-500">No matches</li>}
          {results.map((r) => (
            <li key={r.href}>
              <button type="button" className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50" onClick={() => open(r.href)}>
                <span className="truncate font-medium">{r.name}</span>
                <span className="text-xs text-gray-500">{r.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
