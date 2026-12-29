"use client"

import { useState } from "react"
import { dueLabel } from "@/lib/demo/dates"
import { personById } from "@/lib/demo/people"
import type { Status, Task } from "@/lib/demo/types"
import { TaskForm } from "./forms"
import { Modal } from "./modal"
import { useStore } from "./store"
import { Checklist, Comments } from "./task-extras"
import { isLate, PRIORITY, STATUS } from "./task-row"
import { Avatar, Segmented } from "./ui"

const STATUS_OPTIONS = (Object.keys(STATUS) as Status[]).map((key) => [key, STATUS[key][0]] as const)

export function TaskDrawer({ task, onClose }: { task: Task; onClose: () => void }) {
  const { state, dispatch, today } = useStore()
  const [editing, setEditing] = useState(false)
  if (editing) return <TaskForm task={task} onClose={() => setEditing(false)} />
  return (
    <Modal title={task.title} shape="side" onClose={onClose}>
      <Segmented label="Status" value={task.status} options={STATUS_OPTIONS}
        onChange={(status) => status !== task.status && dispatch({ type: "updateTask", id: task.id, changes: { status } })} />
      <dl className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-2 gap-y-3">
        <dt className="text-gray-500">Assignee</dt>
        <dd className="flex items-center gap-2"><Avatar id={task.assigneeId} />{personById(task.assigneeId).name}</dd>
        <dt className="text-gray-500">Due</dt>
        <dd className={isLate(task, today) ? "font-semibold text-red-700" : ""}>{dueLabel(task.due, today)}</dd>
        <dt className="text-gray-500">Priority</dt>
        <dd className={`font-medium ${PRIORITY[task.priority][1]}`}>{PRIORITY[task.priority][0]}</dd>
        <dt className="text-gray-500">Project</dt>
        <dd>{state.projects.find((p) => p.id === task.projectId)?.name}</dd>
      </dl>
      <div>
        <h3 className="font-semibold">Description</h3>
        <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed text-gray-600">{task.description || "No description."}</p>
      </div>
      <Checklist task={task} />
      <Comments task={task} />
      <div className="mt-auto flex gap-2">
        <button type="button" className="ui-btn flex-1" onClick={() => setEditing(true)}>Edit task</button>
        <button type="button" className="ui-ghost !min-h-10 text-red-700" onClick={() => {
          dispatch({ type: "deleteTask", id: task.id })
          onClose()
        }}>Delete</button>
      </div>
    </Modal>
  )
}
