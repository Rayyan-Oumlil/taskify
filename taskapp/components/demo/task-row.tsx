import { Flag, MessageSquare, SquareCheck } from "lucide-react"
import { isSaving } from "@/lib/demo/api"
import { dueLabel } from "@/lib/demo/dates"
import type { Priority, Status, Task } from "@/lib/demo/types"
import { useStore } from "./store"
import { Avatar } from "./ui"

export const STATUS: Record<Status, [string, string]> = {
  pending: ["Pending", "bg-pink-100 text-pink-800"],
  "in-progress": ["In Progress", "bg-green-100 text-green-800"],
  completed: ["Completed", "bg-blue-100 text-blue-800"],
}

export const PRIORITY: Record<Priority, [string, string]> = {
  low: ["Low", "text-gray-500"],
  medium: ["Medium", "text-amber-700"],
  high: ["High", "text-red-700"],
}

/** Priority, checklist and comments, in one short line. */
export function TaskFacts({ task }: { task: Task }) {
  const [label, color] = PRIORITY[task.priority]
  const done = task.checklist.filter((step) => step.done).length
  return (
    <>
      <span className={`inline-flex items-center gap-1 font-medium ${color}`}><Flag className="h-3 w-3" aria-hidden />{label}<span className="sr-only"> priority</span></span>
      {task.checklist.length > 0 && <span className="inline-flex items-center gap-1"><SquareCheck className="h-3 w-3" aria-hidden />{done}/{task.checklist.length}<span className="sr-only"> steps done</span></span>}
      {task.comments.length > 0 && <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" aria-hidden />{task.comments.length}<span className="sr-only"> {task.comments.length === 1 ? "comment" : "comments"}</span></span>}
    </>
  )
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
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-gray-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 flex-none rounded-full" style={{ background: project?.dot }} />{project?.name}</span>
          <TaskFacts task={task} />
        </span>
      </button>
      <span className={`whitespace-nowrap text-xs md:text-[13px] ${isLate(task, today) ? "font-semibold text-red-700" : "text-gray-500"}`}>{dueLabel(task.due, today)}</span>
      <Badge status={task.status} className="hidden w-[100px] lg:block" />
      <Avatar id={task.assigneeId} />
    </li>
  )
}
