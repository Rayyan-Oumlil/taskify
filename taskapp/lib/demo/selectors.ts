import { addDays, mondayOf } from "./dates.ts"
import type { Priority, State, Task } from "./types.ts"

export type Range = "week" | "lastWeek" | "month" | "all"

const isDone = (t: Pick<Task, "status">) => t.status === "completed"

export function stats(state: State, today: string) {
  const monday = mondayOf(today)
  return {
    todo: state.tasks.filter((t) => t.status === "pending").length,
    doing: state.tasks.filter((t) => t.status === "in-progress").length,
    doneThisWeek: state.tasks.filter((t) => t.completedAt !== undefined && t.completedAt >= monday).length,
    overdue: state.tasks.filter((t) => !isDone(t) && t.due < today).length,
  }
}

export function progress(state: State, projectId: number) {
  const tasks = state.tasks.filter((t) => t.projectId === projectId)
  const done = tasks.filter(isDone).length
  return { total: tasks.length, done, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
}

/** "week" is the next seven days plus anything still open from before. */
export function isInRange(task: Pick<Task, "due" | "status">, range: Range, today: string): boolean {
  const monday = mondayOf(today)
  switch (range) {
    case "week": return task.due <= addDays(today, 6) && (!isDone(task) || task.due >= monday)
    case "lastWeek": return task.due >= addDays(monday, -7) && task.due < monday
    case "month": return task.due.slice(0, 7) === today.slice(0, 7)
    case "all": return true
  }
}

export type Sort = "due" | "priority" | "title"

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

/** Open tasks first, then by due date or the chosen order. */
export const sorted = (tasks: readonly Task[], by: Sort = "due") =>
  [...tasks].sort((a, b) =>
    Number(isDone(a)) - Number(isDone(b)) ||
    (by === "priority" ? RANK[a.priority] - RANK[b.priority] : by === "title" ? a.title.localeCompare(b.title) : 0) ||
    a.due.localeCompare(b.due))

/** An empty value means "any". */
export interface Filters { person: string; status: string; priority: string }

export const matches = (task: Task, { person, status, priority }: Filters) =>
  (!person || task.assigneeId === person) && (!status || task.status === status) && (!priority || task.priority === priority)
