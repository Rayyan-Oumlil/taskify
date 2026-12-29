import { isSaving } from "@/lib/demo/api"
import { dueLabel } from "@/lib/demo/dates"
import type { Status, Task } from "@/lib/demo/types"
import { useStore } from "./store"
import { Avatar } from "./ui"

export const STATUS: Record<Status, [string, string]> = {
  pending: ["Pending", "bg-pink-100 text-pink-800"],
  "in-progress": ["In Progress", "bg-green-100 text-green-800"],
  completed: ["Completed", "bg-blue-100 text-blue-800"],
}

export const isLate = (task: Task, today: string) => task.status !== "completed" && task.due < today

export function Badge({ status, className = "" }: { status: Status; className?: string }) {
  const [label, color] = STATUS[status]
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-center text-xs font-semibold ${color} ${className}`}>{label}</span>
}

export function TaskRow({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const { state, dispatch, today } = useStore()
  const project = state.projects.find((p) => p.id === task.projectId)
  const done = task.status === "completed"
  const saving = isSaving(task)
  return (
    <li className={`ui-row hover:bg-gray-50 ${saving ? "opacity-60" : ""}`}>
      <input type="checkbox" className="h-[18px] w-[18px] flex-none accent-blue-600" aria-label={`Done: ${task.title}`}
        checked={done} disabled={saving} onChange={() => dispatch({ type: "updateTask", id: task.id, changes: { status: done ? "pending" : "completed" } })} />
      <button type="button" className="min-w-0 flex-1 text-left" disabled={saving} onClick={onOpen}>
        <span className={`block break-words text-[15px] font-medium ${done ? "text-gray-500 line-through" : ""}`}>{task.title}</span>
        <span className="flex items-center gap-1.5 text-[13px] text-gray-500">
          <span className="h-2 w-2 rounded-full" style={{ background: project?.dot }} />{project?.name}
        </span>
      </button>
      <span className={`whitespace-nowrap text-xs md:text-[13px] ${isLate(task, today) ? "font-semibold text-red-700" : "text-gray-500"}`}>{dueLabel(task.due, today)}</span>
      <Badge status={task.status} className="hidden w-[100px] lg:block" />
      <Avatar id={task.assigneeId} />
    </li>
  )
}
