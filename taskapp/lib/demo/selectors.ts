import { addDays, mondayOf } from "./dates.ts"
import type { State, Task } from "./types.ts"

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

/** Open tasks first, then by due date. */
export const sorted = (tasks: readonly Task[]) =>
  [...tasks].sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || a.due.localeCompare(b.due))
