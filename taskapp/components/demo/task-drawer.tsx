"use client"

import { dueLabel } from "@/lib/demo/dates"
import { personById } from "@/lib/demo/people"
import type { Task } from "@/lib/demo/types"
import { Modal } from "./modal"
import { useStore } from "./store"
import { Badge, isLate } from "./task-row"
import { Avatar } from "./ui"

export function TaskDrawer({ task, onClose }: { task: Task; onClose: () => void }) {
  const { state, dispatch, today } = useStore()
  const done = task.status === "completed"
  return (
    <Modal title={task.title} shape="side" onClose={onClose}>
      <Badge status={task.status} className="self-start" />
      <dl className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-2 gap-y-3">
        <dt className="text-gray-500">Assignee</dt>
        <dd className="flex items-center gap-2"><Avatar id={task.assigneeId} />{personById(task.assigneeId).name}</dd>
        <dt className="text-gray-500">Due</dt>
        <dd className={isLate(task, today) ? "font-semibold text-red-700" : ""}>{dueLabel(task.due, today)}</dd>
        <dt className="text-gray-500">Project</dt>
        <dd>{state.projects.find((p) => p.id === task.projectId)?.name}</dd>
      </dl>
      <div>
        <h3 className="font-semibold">Description</h3>
        <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed text-gray-600">{task.description || "No description."}</p>
      </div>
      <div className="mt-auto flex gap-2">
        <button type="button" className="ui-btn flex-1" onClick={() => dispatch({ type: "toggleTask", id: task.id })}>{done ? "Reopen task" : "Mark complete"}</button>
        <button type="button" className="ui-ghost !min-h-10 text-red-700" onClick={() => {
          dispatch({ type: "deleteTask", id: task.id })
          onClose()
        }}>Delete</button>
      </div>
    </Modal>
  )
}
