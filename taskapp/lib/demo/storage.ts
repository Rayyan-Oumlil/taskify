import { addDays, diffDays, toISO } from "./dates.ts"
import { createSeed } from "./seed.ts"
import type { State } from "./types.ts"

export const STORAGE_KEY = "taskify-demo"

export type Problem = "unreadable" | "blocked" | "unsaved" | null

const LISTS = ["projects", "tasks", "notes", "chats", "docs", "activity"] as const

function isState(value: unknown): value is State {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return v.version === 1 && typeof v.savedOn === "string" && typeof v.nextId === "number" && LISTS.every((k) => Array.isArray(v[k]))
}

/** Moves every date forward by the days since the last visit, so the sample never looks abandoned. */
function rebase(state: State, today: string): State {
  const days = diffDays(state.savedOn, today)
  if (days === 0) return state
  return {
    ...state,
    savedOn: today,
    tasks: state.tasks.map((t) => ({
      ...t,
      due: addDays(t.due, days),
      ...(t.completedAt ? { completedAt: addDays(t.completedAt, days) } : {}),
    })),
    docs: state.docs.map((d) => ({ ...d, added: addDays(d.added, days) })),
    activity: state.activity.map((a) => ({ ...a, at: a.at + days * 86_400_000 })),
  }
}

export function loadState(storage: Pick<Storage, "getItem">, now: Date): { state: State; problem: Problem } {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch (error) {
    console.error("Taskify: browser storage is blocked", error)
    return { state: createSeed(now), problem: "blocked" }
  }
  if (raw === null) return { state: createSeed(now), problem: null }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isState(parsed)) throw new Error("unexpected shape")
    return { state: rebase(parsed, toISO(now)), problem: null }
  } catch (error) {
    console.error("Taskify: saved demo data could not be read", error)
    return { state: createSeed(now), problem: "unreadable" }
  }
}
