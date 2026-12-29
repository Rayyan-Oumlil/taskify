import { test } from "node:test"
import assert from "node:assert/strict"
import { addDays, dueLabel, toISO } from "./dates.ts"
import { createSeed } from "./seed.ts"
import { reduce } from "./reducer.ts"
import { progress, stats, tasksInRange } from "./selectors.ts"
import { loadState, STORAGE_KEY } from "./storage.ts"

const now = new Date(2026, 11, 29, 10, 0) // Tuesday
const today = toISO(now)
const seed = () => createSeed(now)

test("due labels are relative to today", () => {
  assert.equal(dueLabel(today, today), "Today")
  assert.equal(dueLabel(addDays(today, -1), today), "Yesterday")
  assert.equal(dueLabel(addDays(today, 1), today), "Tomorrow")
  assert.equal(dueLabel(addDays(today, 3), today), "Fri")
  assert.equal(dueLabel("2027-02-10", today), "Feb 10")
})

test("seed gives the numbers shown in the design", () => {
  assert.deepEqual(stats(seed(), today), { todo: 3, doing: 2, doneThisWeek: 2, overdue: 1 })
})

test("adding a task does not mutate the old state and logs activity", () => {
  const before = seed()
  const after = reduce(before, { type: "addTask", title: "  Ship it ", assigneeId: "me", projectId: before.projects[0].id, due: today, description: "" }, now)
  assert.equal(after.tasks.length, before.tasks.length + 1)
  assert.equal(after.tasks.at(-1)!.title, "Ship it")
  assert.equal(after.activity.length, before.activity.length + 1)
  assert.notEqual(after.tasks, before.tasks)
})

test("blank titles are ignored", () => {
  const s = seed()
  assert.equal(reduce(s, { type: "addTask", title: "   ", assigneeId: "me", projectId: s.projects[0].id, due: today, description: "" }, now), s)
  assert.equal(reduce(s, { type: "addProject", name: " " }, now), s)
  assert.equal(reduce(s, { type: "sendMessage", chatId: s.chats[0].id, text: " " }, now), s)
})

test("toggling a task completes it and back again", () => {
  const s = seed()
  const id = s.tasks.find((t) => t.status === "pending")!.id
  const done = reduce(s, { type: "toggleTask", id }, now)
  assert.equal(done.tasks.find((t) => t.id === id)!.status, "completed")
  assert.equal(stats(done, today).doneThisWeek, 3)
  const undone = reduce(done, { type: "toggleTask", id }, now)
  assert.equal(undone.tasks.find((t) => t.id === id)!.completedAt, undefined)
})

test("deleting a task removes it", () => {
  const s = seed()
  assert.equal(reduce(s, { type: "deleteTask", id: s.tasks[0].id }, now).tasks.some((t) => t.id === s.tasks[0].id), false)
})

test("project progress is done over total", () => {
  const s = seed()
  const event = s.projects.find((p) => p.name === "Event Planning")!
  assert.deepEqual(progress(s, event.id), { total: 2, done: 1, percent: 50 })
  assert.deepEqual(progress(reduce(s, { type: "addProject", name: "Empty" }, now), 999999), { total: 0, done: 0, percent: 0 })
})

test("ranges: this week keeps overdue open tasks, last week does not include next week", () => {
  const s = seed()
  assert.ok(tasksInRange(s, "week", today).some((t) => t.due < today && t.status !== "completed"))
  assert.ok(tasksInRange(s, "lastWeek", today).every((t) => t.due < "2026-12-28"))
  assert.ok(tasksInRange(s, "month", today).every((t) => t.due.startsWith("2026-12")))
})

test("opening a chat for a person reuses the existing one", () => {
  const s = seed()
  const lily = s.chats.find((c) => c.name === "Lily Grace")!
  assert.equal(reduce(s, { type: "openChat", personId: lily.personId! }, now).chats.length, s.chats.length)
  const next = reduce(s, { type: "openChat", personId: "ar" }, now)
  assert.equal(next.chats.length, s.chats.length + 1)
  assert.equal(next.chats[0].personId, "ar")
})

function memory(value: string | null) {
  return { getItem: (k: string) => (k === STORAGE_KEY ? value : null) }
}

test("first visit gets fresh sample data with no warning", () => {
  const r = loadState(memory(null), now)
  assert.equal(r.problem, null)
  assert.equal(r.state.tasks.length, seed().tasks.length)
})

test("unreadable saved data is reported, not silently replaced", () => {
  assert.equal(loadState(memory("{nope"), now).problem, "unreadable")
  assert.equal(loadState(memory(JSON.stringify({ version: 0 })), now).problem, "unreadable")
  assert.equal(loadState({ getItem: () => { throw new Error("blocked") } }, now).problem, "blocked")
})

test("saved dates move forward so the demo does not go stale", () => {
  const saved = JSON.stringify(seed())
  const later = new Date(2027, 0, 8, 9, 0) // ten days on
  const { state } = loadState(memory(saved), later)
  assert.equal(state.tasks[0].due, addDays(seed().tasks[0].due, 10))
  assert.deepEqual(stats(state, toISO(later)).overdue, 1)
})
