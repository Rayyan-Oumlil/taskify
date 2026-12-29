import { test } from "node:test"
import assert from "node:assert/strict"
import { createClient, isSaving, optimistic, SESSION_KEY } from "./api.ts"
import { addDays, dueLabel, toISO } from "./dates.ts"
import { isInRange, matches, progress, sorted, stats } from "./selectors.ts"
import type { Priority, State, Status } from "./types.ts"

const now = new Date(2026, 11, 29, 10, 0) // Tuesday
const today = toISO(now)

const task = (id: number, projectId: number, status: Status, due: number, completedAt?: string) =>
  ({ id, projectId, status, title: `task ${id}`, description: "", assigneeId: "me", due: addDays(today, due), priority: "medium" as Priority, checklist: [], comments: [], ...(completedAt ? { completedAt } : {}) })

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
  assert.ok(isInRange(state.tasks[1], "week", today))
  const later = task(4, 1, "pending", 90)
  assert.deepEqual((["week", "lastWeek", "month", "all"] as const).filter((range) => isInRange(later, range, today)), ["all"])
})

test("a change shows at once without touching the confirmed state", () => {
  const done = optimistic(state, { type: "updateTask", id: 1, changes: { status: "completed" } }, today)
  assert.equal(done.tasks[0].completedAt, today)
  assert.equal(state.tasks[0].status, "pending")
  assert.equal(optimistic(done, { type: "updateTask", id: 1, changes: { status: "pending" } }, today).tasks[0].completedAt, undefined)
  const renamed = optimistic(done, { type: "updateTask", id: 3, changes: { title: "new" } }, addDays(today, 1))
  assert.equal(renamed.tasks[2].completedAt, today)
})

test("rows waiting for the server get distinct temporary ids", () => {
  const add = { type: "addTask", title: "x", description: "", assigneeId: "me", projectId: 1, due: today, priority: "low" } as const
  const twice = optimistic(optimistic(state, add, today), add, today)
  assert.deepEqual(twice.tasks.slice(3).map((t) => [t.id, isSaving(t)]), [[-1, true], [-2, true]])
})

test("deleting a project hides its tasks and files", () => {
  const after = optimistic(state, { type: "deleteProject", id: 1 }, today)
  assert.deepEqual([after.projects, after.tasks, after.docs], [[], [], []])
})

test("filters combine, and high priority comes first when asked", () => {
  const rows = [{ ...task(1, 1, "pending", 0), priority: "low" as const }, { ...task(2, 1, "pending", 5), priority: "high" as const, assigneeId: "lg" }, { ...task(3, 1, "completed", 0), priority: "high" as const }]
  const any = { person: "", status: "", priority: "" }
  const ids = (filters: Parameters<typeof matches>[1]) => rows.filter((t) => matches(t, filters)).map((t) => t.id)
  assert.deepEqual(ids(any), [1, 2, 3])
  assert.deepEqual(ids({ ...any, priority: "high" }), [2, 3])
  assert.deepEqual(ids({ person: "lg", status: "pending", priority: "high" }), [2])
  assert.deepEqual(sorted(rows).map((t) => t.id), [1, 2, 3])
  assert.deepEqual(sorted(rows, "priority").map((t) => t.id), [2, 1, 3])
})

test("a deleted task comes back as it was, once", () => {
  const [first] = state.tasks
  const gone = optimistic(state, { type: "deleteTask", id: 1 }, today)
  const back = optimistic(gone, { type: "restoreTask", task: first }, today)
  assert.deepEqual(back.tasks.filter((t) => t.id === 1), [first])
  assert.equal(optimistic(state, { type: "restoreTask", task: first }, today).tasks.length, 3)
})

function server(handler: (method: string, path: string, auth: string | undefined) => [number, unknown]) {
  const calls: string[] = []
  const bodies: unknown[] = []
  const store = new Map<string, string>()
  const client = createClient({
    base: "http://api",
    now: () => now,
    storage: () => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) }),
    fetch: (async (url: string, init: RequestInit) => {
      const path = url.replace("http://api", "")
      calls.push(`${init.method} ${path}`)
      if (init.body) bodies.push(JSON.parse(init.body as string))
      const [status, body] = handler(init.method!, path, (init.headers as Record<string, string>).Authorization)
      return new Response(JSON.stringify(body), { status })
    }) as typeof fetch,
  })
  return { client, calls, store, bodies }
}

const empty = { tasks: [], notes: [], projects: [], chats: [], documents: [], notifications: [] }
const session = (token: string, rows = {}) => ({ token, expiresAt: now.getTime() + 1000, state: { ...empty, ...rows } })

test("a first visit costs one request and maps the server's rows", async () => {
  const { client, calls, store } = server(() => [201, session("a", {
    tasks: [{ id: 1, title: "t", description: "", status: "completed", assignee: "lg", projectId: 2, due: today, completedOn: today }],
  })])
  const loaded = await client.load()
  assert.deepEqual(calls, ["POST /session"])
  assert.equal(loaded.tasks[0].assigneeId, "lg")
  assert.equal(loaded.tasks[0].completedAt, today)
  assert.ok(!store.get(SESSION_KEY)!.includes("tasks"))
})

test("coming back costs one request", async () => {
  const { client, calls, store } = server(() => [200, empty])
  store.set(SESSION_KEY, JSON.stringify(session("a")))
  await client.load()
  assert.deepEqual(calls, ["GET /state"])
})

test("two loads at once share one new workspace", async () => {
  const { client, calls } = server(() => [201, session("a")])
  await Promise.all([client.load(), client.load()])
  assert.deepEqual(calls, ["POST /session"])
})

test("an expired session is replaced once", async () => {
  const { client, calls, store } = server((method, path) =>
    path === "/session" ? [201, session("new")] : [401, { error: "invalid or expired session" }])
  store.set(SESSION_KEY, JSON.stringify(session("old")))
  await client.load()
  assert.deepEqual(calls, ["GET /state", "POST /session"])
})

test("an edit sends only what changed, under the server's names", async () => {
  const { client, calls, store, bodies } = server(() => [200, {}])
  store.set(SESSION_KEY, JSON.stringify(session("a")))
  await client.perform({ type: "updateTask", id: 1, changes: { assigneeId: "lg", status: "in-progress" } }, state)
  assert.deepEqual(calls, ["PUT /tasks/1", "POST /notifications"])
  assert.deepEqual(bodies, [{ assignee: "lg", status: "in-progress", today }, { message: "moved “task 1” to In Progress" }])
})

test("a file is sent whole and read back without being parsed", async () => {
  const { client, calls, store, bodies } = server((_, path) => (path.endsWith("/contents") ? [200, "raw"] : [201, {}]))
  store.set(SESSION_KEY, JSON.stringify(session("a")))
  const bytes = new Uint8Array(20_000).fill(200)
  await client.perform({ type: "addDoc", file: new File([bytes], "a.bin"), projectId: 1 }, state)
  assert.deepEqual(Buffer.from((bodies[0] as { contents: string }).contents, "base64"), Buffer.from(bytes))
  assert.equal(await (await client.contents(3)).text(), '"raw"')
  assert.deepEqual(calls, ["POST /documents", "POST /notifications", "GET /documents/3/contents"])
})

test("ticking a step is saved but not announced", async () => {
  const { client, calls, store } = server(() => [200, {}])
  store.set(SESSION_KEY, JSON.stringify(session("a")))
  await client.perform({ type: "updateTask", id: 1, changes: { checklist: [{ text: "x", done: true }] } }, state)
  assert.deepEqual(calls, ["PUT /tasks/1"])
})

test("server errors are reported, never replaced by sample data", async () => {
  const { client } = server(() => [500, { error: "something went wrong" }])
  await assert.rejects(client.load(), /something went wrong/)
})

test("blank input sends nothing", async () => {
  const { client, calls } = server(() => [200, {}])
  assert.equal(await client.perform({ type: "addProject", name: "  " }, state), false)
  assert.equal(await client.perform({ type: "sendMessage", chatId: 4, text: " " }, state), false)
  assert.equal(await client.perform({ type: "readChat", id: 4 }, state), false)
  assert.deepEqual(calls, [])
})
