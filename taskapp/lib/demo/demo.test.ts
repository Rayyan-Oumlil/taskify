import { test } from "node:test"
import assert from "node:assert/strict"
import { createClient, optimistic, SESSION_KEY } from "./api.ts"
import { addDays, dueLabel, toISO } from "./dates.ts"
import { progress, stats, tasksInRange } from "./selectors.ts"
import type { State, Status } from "./types.ts"

const now = new Date(2026, 11, 29, 10, 0) // Tuesday
const today = toISO(now)

const task = (id: number, projectId: number, status: Status, due: number, completedAt?: string) =>
  ({ id, projectId, status, title: `task ${id}`, description: "", assigneeId: "me", due: addDays(today, due), ...(completedAt ? { completedAt } : {}) })

const state: State = {
  projects: [{ id: 1, name: "One", dot: "#000000" }],
  tasks: [task(1, 1, "pending", 2), task(2, 1, "in-progress", -1), task(3, 1, "completed", 0, today)],
  notes: [{ id: 9, title: "n", body: "", done: false }],
  chats: [{ id: 4, name: "Team", unread: 0, messages: [] }],
  docs: [],
  activity: [],
}

test("due labels are relative to today", () => {
  assert.equal(dueLabel(today, today), "Today")
  assert.equal(dueLabel(addDays(today, -1), today), "Yesterday")
  assert.equal(dueLabel(addDays(today, 1), today), "Tomorrow")
  assert.equal(dueLabel(addDays(today, 3), today), "Fri")
  assert.equal(dueLabel("2027-02-10", today), "Feb 10")
})

test("counts, progress and ranges", () => {
  assert.deepEqual(stats(state, today), { todo: 1, doing: 1, doneThisWeek: 1, overdue: 1 })
  assert.deepEqual(progress(state, 1), { total: 3, done: 1, percent: 33 })
  assert.deepEqual(progress(state, 99), { total: 0, done: 0, percent: 0 })
  assert.ok(tasksInRange(state, "week", today).some((t) => t.id === 2))
})

test("ticking shows at once without mutating the confirmed state", () => {
  const done = optimistic(state, { type: "toggleTask", id: 1 }, today)
  assert.equal(done.tasks[0].status, "completed")
  assert.equal(state.tasks[0].status, "pending")
  assert.equal(optimistic(done, { type: "toggleTask", id: 1 }, today).tasks[0].completedAt, undefined)
})

function server(handler: (method: string, path: string, auth: string | undefined) => [number, unknown]) {
  const calls: string[] = []
  const store = new Map<string, string>()
  const client = createClient({
    base: "http://api",
    now: () => now,
    storage: () => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) }),
    fetch: (async (url: string, init: RequestInit) => {
      const path = url.replace("http://api", "")
      calls.push(`${init.method} ${path}`)
      const [status, body] = handler(init.method!, path, (init.headers as Record<string, string>).Authorization)
      return new Response(JSON.stringify(body), { status })
    }) as typeof fetch,
  })
  return { client, calls, store }
}

const session = (token: string) => ({ token, expiresAt: now.getTime() + 1000 })

test("a first visit opens one session, then maps the server's rows", async () => {
  const { client, calls, store } = server((method, path) => {
    if (path === "/session") return [201, session("a")]
    if (path === "/tasks") return [200, [{ id: 1, title: "t", description: "", status: "completed", assignee: "lg", projectId: 2, due: today, completedOn: today }]]
    return [200, []]
  })
  const loaded = await client.load()
  assert.equal(calls.filter((c) => c === "POST /session").length, 1)
  assert.equal(loaded.tasks[0].assigneeId, "lg")
  assert.equal(loaded.tasks[0].completedAt, today)
  assert.ok(store.has(SESSION_KEY))
})

test("an expired session is replaced once", async () => {
  const { client, calls, store } = server((method, path, auth) => {
    if (path === "/session") return [201, session("new")]
    return auth === "Bearer new" ? [200, []] : [401, { error: "invalid or expired session" }]
  })
  store.set(SESSION_KEY, JSON.stringify(session("old")))
  await client.load()
  assert.equal(calls.filter((c) => c === "POST /session").length, 1)
})

test("server errors are reported, never replaced by sample data", async () => {
  const { client } = server((method, path) => (path === "/session" ? [201, session("a")] : [500, { error: "something went wrong" }]))
  await assert.rejects(client.load(), /something went wrong/)
})

test("blank input sends nothing", async () => {
  const { client, calls } = server(() => [200, {}])
  assert.equal(await client.perform({ type: "addProject", name: "  " }, state), false)
  assert.equal(await client.perform({ type: "sendMessage", chatId: 4, text: " " }, state), false)
  assert.equal(await client.perform({ type: "readChat", id: 4 }, state), false)
  assert.deepEqual(calls, [])
})
