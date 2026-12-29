"use client"

import { X } from "lucide-react"
import { useState, type FormEvent } from "react"
import { ago } from "@/lib/demo/dates"
import { personById } from "@/lib/demo/people"
import type { Step, Task } from "@/lib/demo/types"
import { useStore } from "./store"
import { Avatar } from "./ui"

const MAX_STEPS = 20
const MAX_COMMENTS = 50

/** One line of text and a button. Gives the text back when it could not be saved. */
function AddLine({ label, button, maxLength, onAdd }: { label: string; button: string; maxLength: number; onAdd: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("")
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const typed = text.trim()
    if (!typed) return
    setText("")
    if (!(await onAdd(typed))) setText((now) => now || typed)
  }
  return (
    <form className="mt-2 flex gap-2" onSubmit={submit}>
      <input className="ui-field" aria-label={label} placeholder={label} maxLength={maxLength} value={text} onChange={(event) => setText(event.target.value)} />
      <button type="submit" className="ui-ghost !min-h-10">{button}</button>
    </form>
  )
}

export function Checklist({ task }: { task: Task }) {
  const { dispatch } = useStore()
  const save = (checklist: Step[]) => dispatch({ type: "updateTask", id: task.id, changes: { checklist } })
  const done = task.checklist.filter((step) => step.done).length
  return (
    <section aria-label="Checklist">
      <h3 className="font-semibold">Checklist{task.checklist.length > 0 && <span className="font-normal text-gray-500"> {done} of {task.checklist.length}</span>}</h3>
      <ul>
        {task.checklist.map((step, index) => (
          <li key={index} className="flex items-center gap-1">
            <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-[18px] w-[18px] flex-none accent-blue-600" checked={step.done}
                onChange={() => save(task.checklist.map((other, i) => (i === index ? { ...other, done: !other.done } : other)))} />
              <span className={`min-w-0 break-words ${step.done ? "text-gray-500 line-through" : ""}`}>{step.text}</span>
            </label>
            <button type="button" className="ui-icon text-gray-400" aria-label={`Remove step: ${step.text}`} onClick={() => save(task.checklist.filter((_, i) => i !== index))}><X className="h-4 w-4" aria-hidden /></button>
          </li>
        ))}
      </ul>
      {task.checklist.length < MAX_STEPS && <AddLine label="Add a step" button="Add" maxLength={120} onAdd={(text) => save([...task.checklist, { text, done: false }])} />}
    </section>
  )
}

export function Comments({ task }: { task: Task }) {
  const { dispatch } = useStore()
  return (
    <section aria-label="Comments">
      <h3 className="font-semibold">Comments</h3>
      <ul className="mt-2 flex flex-col gap-3">
        {task.comments.map((comment, index) => (
          <li key={index} className={`flex gap-2 ${comment.at ? "" : "opacity-60"}`}>
            <Avatar id={comment.author} />
            <span className="min-w-0 flex-1">
              <span className="text-[13px] text-gray-500"><b className="font-semibold text-gray-900">{personById(comment.author).name}</b> {comment.at ? ago(Date.parse(comment.at), Date.now()) : "Sending…"}</span>
              <span className="block whitespace-pre-wrap break-words">{comment.text}</span>
            </span>
          </li>
        ))}
      </ul>
      {task.comments.length < MAX_COMMENTS && <AddLine label="Write a comment" button="Send" maxLength={500} onAdd={(text) => dispatch({ type: "addComment", id: task.id, text })} />}
    </section>
  )
}
