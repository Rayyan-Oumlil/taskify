"use client"

import { useState, type DragEvent } from "react"
import { isSaving } from "@/lib/demo/api"
import { dueLabel } from "@/lib/demo/dates"
import type { Status, Task } from "@/lib/demo/types"
import { useStore } from "./store"
import { Badge, isLate, STATUS, TaskFacts } from "./task-row"
import { Avatar } from "./ui"

const COLUMNS = Object.keys(STATUS) as Status[]

/** One column per status. Drag a card with a mouse; on a phone, use the status list on the card. */
export function TaskColumns({ tasks, onOpen }: { tasks: readonly Task[]; onOpen: (id: number) => void }) {
  const { dispatch } = useStore()
  const [dragged, setDragged] = useState<Task | null>(null)
  const [over, setOver] = useState<Status | null>(null)
  const move = (task: Task, status: Status) => {
    if (task.status !== status) dispatch({ type: "updateTask", id: task.id, changes: { status } })
  }
  const stop = () => {
    setDragged(null)
    setOver(null)
  }
  return (
    <div className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto px-3.5 pb-4 md:grid md:grid-cols-3 md:px-5">
      {COLUMNS.map((status) => {
        const cards = tasks.filter((task) => task.status === status)
        return (
          <section key={status} aria-label={STATUS[status][0]}
            className={`flex w-[82%] flex-none snap-center flex-col gap-2 rounded-lg p-2 md:w-auto ${over === status ? "bg-blue-50 outline outline-2 outline-blue-600" : "bg-gray-50"}`}
            onDragOver={(event: DragEvent) => {
              if (!dragged) return
              event.preventDefault()
              setOver(status)
            }}
            onDragLeave={(event: DragEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null) }}
            onDrop={(event: DragEvent) => {
              event.preventDefault()
              if (dragged) move(dragged, status)
              stop()
            }}>
            <h3 className="flex items-center justify-between px-1 py-1"><Badge status={status} /><span className="text-[13px] text-gray-500">{cards.length}</span></h3>
            {cards.map((task) => (
              <Card key={task.id} task={task} onOpen={() => onOpen(task.id)} onMove={(to) => move(task, to)} onDragStart={() => setDragged(task)} onDragEnd={stop} />
            ))}
            {cards.length === 0 && <p className="px-1 py-3 text-gray-500">Nothing here.</p>}
          </section>
        )
      })}
    </div>
  )
}

function Card({ task, onOpen, onMove, onDragStart, onDragEnd }: { task: Task; onOpen: () => void; onMove: (status: Status) => void; onDragStart: () => void; onDragEnd: () => void }) {
  const { state, today } = useStore()
  const project = state.projects.find((p) => p.id === task.projectId)
  const saving = isSaving(task)
  return (
    <article draggable={!saving} className={`flex flex-col gap-2 rounded-lg border bg-white p-3 shadow-sm ${saving ? "opacity-60" : "md:cursor-grab"}`}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.title)
        event.dataTransfer.effectAllowed = "move"
        onDragStart()
      }}
      onDragEnd={onDragEnd}>
      <button type="button" disabled={saving} className={`break-words text-left text-[15px] font-medium [overflow-wrap:anywhere] ${task.status === "completed" ? "text-gray-500 line-through" : ""}`} onClick={onOpen}>{task.title}</button>
      <span className="flex items-center gap-1.5 text-[13px] text-gray-500"><span className="h-2 w-2 flex-none rounded-full" style={{ background: project?.dot }} /><span className="truncate">{project?.name}</span></span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-gray-500">
        <TaskFacts task={task} />
        <span className={isLate(task, today) ? "font-semibold text-red-700" : ""}>{dueLabel(task.due, today)}</span>
      </span>
      <span className="flex items-center justify-between gap-2">
        <select className="min-h-9 min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-[13px]" aria-label={`Move ${task.title}`} disabled={saving} value={task.status} onChange={(event) => onMove(event.target.value as Status)}>
          {COLUMNS.map((status) => <option key={status} value={status}>{STATUS[status][0]}</option>)}
        </select>
        <Avatar id={task.assigneeId} />
      </span>
    </article>
  )
}
