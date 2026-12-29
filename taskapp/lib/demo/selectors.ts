import { addDays, mondayOf } from "./dates.ts"
import type { State, Task } from "./types.ts"

export type Range = "week" | "lastWeek" | "month"

const isDone = (t: Task) => t.status === "completed"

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

/** "week" is the next seven days plus anything still open from before. Open tasks come first. */
export function tasksInRange(state: State, range: Range, today: string): Task[] {
  const monday = mondayOf(today)
  const inRange: Record<Range, (t: Task) => boolean> = {
    week: (t) => t.due <= addDays(today, 6) && (!isDone(t) || t.due >= monday),
    lastWeek: (t) => t.due >= addDays(monday, -7) && t.due < monday,
    month: (t) => t.due.slice(0, 7) === today.slice(0, 7),
  }
  return state.tasks
    .filter(inRange[range])
    .sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || a.due.localeCompare(b.due))
}
