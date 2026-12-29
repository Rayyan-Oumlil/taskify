"use client"

import { useState } from "react"
import { addDays, format, mondayOf } from "@/lib/demo/dates"
import { NewNoteForm } from "./forms"
import { useStore } from "./store"
import { Avatar } from "./ui"

const EVENTS = [
  { title: "Kickoff meeting", time: "1:00 PM to 2:30 PM", people: ["lg", "ar"] },
  { title: "Design review", time: "4:00 PM to 5:00 PM", people: ["zj"] },
]

export function Schedule() {
  const { today } = useStore()
  const days = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), i))
  const short = (iso: string) => format(iso, { month: "short", day: "numeric" })
  return (
    <section className="ui-card">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-bold">Schedule</h2>
        <span className="text-gray-500">{short(days[0])} – {short(days[6])}</span>
      </div>
      <div className="grid grid-cols-7 px-3 pb-3 text-center text-gray-500">
        {days.map((day) => (
          <div key={day}>
            {format(day, { weekday: "narrow" })}
            <span aria-current={day === today ? "date" : undefined}
              className={`mx-auto mt-1.5 block h-7 w-7 rounded-full leading-7 ${day === today ? "bg-purple-500 text-white" : "text-gray-900"}`}>
              {Number(day.slice(8))}
            </span>
          </div>
        ))}
      </div>
      <ul>
        {EVENTS.map((event) => (
          <li key={event.title} className="ui-row">
            <span className="h-2 w-2 flex-none rounded-full bg-blue-500" />
            <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{event.title}</span><span className="ui-sub">{event.time}</span></span>
            {event.people.map((id) => <Avatar key={id} id={id} />)}
          </li>
        ))}
      </ul>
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
          <li key={note.id}>
            <label className="ui-row cursor-pointer">
              <input type="checkbox" className="h-[18px] w-[18px] flex-none accent-blue-600" checked={note.done}
                onChange={() => dispatch({ type: "toggleNote", id: note.id })} />
              <span className={`min-w-0 flex-1 break-words ${note.done ? "text-gray-500 line-through" : ""}`}>
                <span className="block text-[15px] font-medium">{note.title}</span>
                <span className="ui-sub">{note.body}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {adding && <NewNoteForm onClose={() => setAdding(false)} />}
    </section>
  )
}
