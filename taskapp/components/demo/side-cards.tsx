"use client"

import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { useState } from "react"
import { isSaving } from "@/lib/demo/api"
import { addDays, format, mondayOf } from "@/lib/demo/dates"
import { sorted } from "@/lib/demo/selectors"
import { NewNoteForm } from "./forms"
import { useStore } from "./store"
import { Avatar } from "./ui"

/** The tasks due on each day of a week. */
export function Schedule({ onOpen }: { onOpen: (taskId: number) => void }) {
  const { state, today } = useStore()
  const [day, setDay] = useState(today)
  const days = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(day), i))
  const due = (iso: string) => sorted(state.tasks.filter((t) => t.due === iso && !isSaving(t)))
  const short = (iso: string) => format(iso, { month: "short", day: "numeric" })
  const tasks = due(day)
  return (
    <section className="ui-card">
      <div className="flex items-center gap-1 py-3 pl-5 pr-3">
        <h2 className="mr-auto text-lg font-bold">Schedule</h2>
        <button type="button" className="ui-icon" aria-label="Previous week" onClick={() => setDay(addDays(day, -7))}><ChevronLeft className="h-4 w-4" aria-hidden /></button>
        <span className="text-gray-600">{short(days[0])} – {short(days[6])}</span>
        <button type="button" className="ui-icon" aria-label="Next week" onClick={() => setDay(addDays(day, 7))}><ChevronRight className="h-4 w-4" aria-hidden /></button>
      </div>
      <div className="grid grid-cols-7 px-3 pb-3 text-center text-gray-500">
        {days.map((iso) => {
          const count = due(iso).length
          return (
            <button key={iso} type="button" aria-pressed={iso === day} aria-current={iso === today ? "date" : undefined} onClick={() => setDay(iso)}
              aria-label={`${format(iso, { weekday: "long", month: "long", day: "numeric" })}, ${count} due`} className="flex flex-col items-center gap-1 rounded-lg py-1 hover:bg-gray-50">
              {format(iso, { weekday: "narrow" })}
              <span className={`h-7 w-7 rounded-full leading-7 ${iso === day ? "bg-blue-600 text-white" : iso === today ? "bg-blue-100 text-blue-700" : "text-gray-900"}`}>{Number(iso.slice(8))}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${count ? "bg-blue-600" : ""}`} />
            </button>
          )
        })}
      </div>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} className="ui-row">
            <button type="button" className={`min-w-0 flex-1 break-words text-left text-[15px] font-medium ${task.status === "completed" ? "text-gray-500 line-through" : ""}`} onClick={() => onOpen(task.id)}>{task.title}</button>
            <Avatar id={task.assigneeId} />
          </li>
        ))}
      </ul>
      {tasks.length === 0 && <p className="ui-row text-gray-500">Nothing due {day === today ? "today" : `on ${short(day)}`}.</p>}
    </section>
  )
}

export function Notes() {
  const { state, dispatch } = useStore()
  const [adding, setAdding] = useState(false)
  return (
    <section className="ui-card">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-bold">Notes</h2>
        <button type="button" className="ui-ghost" onClick={() => setAdding(true)}>+ Add</button>
      </div>
      <ul>
        {state.notes.map((note) => (
          <li key={note.id} className={`ui-row ${isSaving(note) ? "opacity-60" : ""}`}>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-[18px] w-[18px] flex-none accent-blue-600" checked={note.done} disabled={isSaving(note)}
                onChange={() => dispatch({ type: "checkNote", id: note.id, done: !note.done })} />
              <span className={`min-w-0 flex-1 break-words ${note.done ? "text-gray-500 line-through" : ""}`}>
                <span className="block text-[15px] font-medium">{note.title}</span>
                <span className="ui-sub">{note.body}</span>
              </span>
            </label>
            <button type="button" className="ui-icon -mr-2 text-gray-400" aria-label={`Delete note: ${note.title}`} disabled={isSaving(note)} onClick={() => dispatch({ type: "deleteNote", id: note.id })}><X className="h-4 w-4" aria-hidden /></button>
          </li>
        ))}
      </ul>
      {state.notes.length === 0 && <p className="ui-row text-gray-500">No notes yet.</p>}
      {adding && <NewNoteForm onClose={() => setAdding(false)} />}
    </section>
  )
}
