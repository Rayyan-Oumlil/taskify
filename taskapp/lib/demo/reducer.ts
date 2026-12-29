import { toISO } from "./dates.ts"
import { createSeed } from "./seed.ts"
import { personById } from "./people.ts"
import type { State, Task } from "./types.ts"

export type Action =
  | { type: "addTask"; title: string; description: string; assigneeId: string; projectId: number; due: string }
  | { type: "toggleTask"; id: number }
  | { type: "deleteTask"; id: number }
  | { type: "addProject"; name: string }
  | { type: "addNote"; title: string; body: string }
  | { type: "toggleNote"; id: number }
  | { type: "openChat"; personId: string }
  | { type: "readChat"; id: number }
  | { type: "sendMessage"; chatId: number; text: string }
  | { type: "addDoc"; name: string; size: number; projectId: number }
  | { type: "deleteDoc"; id: number }
  | { type: "replace"; state: State }
  | { type: "reset" }

const DOTS = ["#F472B6", "#4ADE80", "#60A5FA", "#FBBF24", "#A78BFA", "#F87171"]
const ACTIVITY_LIMIT = 20

const log = (state: State, id: number, text: string, now: Date) =>
  [{ id, personId: "me", text, at: now.getTime() }, ...state.activity].slice(0, ACTIVITY_LIMIT)

export function reduce(state: State, action: Action, now: Date = new Date()): State {
  const id = state.nextId
  switch (action.type) {
    case "addTask": {
      const title = action.title.trim()
      if (!title) return state
      const task: Task = {
        id, title, status: "pending",
        description: action.description.trim(),
        assigneeId: action.assigneeId, projectId: action.projectId, due: action.due,
      }
      return { ...state, nextId: id + 2, tasks: [...state.tasks, task], activity: log(state, id + 1, `added “${title}”`, now) }
    }
    case "toggleTask": {
      const task = state.tasks.find((t) => t.id === action.id)
      if (!task) return state
      const { completedAt, ...open } = task
      const next: Task = completedAt || task.status === "completed"
        ? { ...open, status: "pending" }
        : { ...task, status: "completed", completedAt: toISO(now) }
      const verb = next.status === "completed" ? "completed" : "reopened"
      return { ...state, nextId: id + 1, tasks: state.tasks.map((t) => (t.id === action.id ? next : t)), activity: log(state, id, `${verb} “${task.title}”`, now) }
    }
    case "deleteTask": {
      const task = state.tasks.find((t) => t.id === action.id)
      if (!task) return state
      return { ...state, nextId: id + 1, tasks: state.tasks.filter((t) => t.id !== action.id), activity: log(state, id, `deleted “${task.title}”`, now) }
    }
    case "addProject": {
      const name = action.name.trim()
      if (!name) return state
      return { ...state, nextId: id + 1, projects: [...state.projects, { id, name, dot: DOTS[state.projects.length % DOTS.length] }] }
    }
    case "addNote": {
      const title = action.title.trim()
      if (!title) return state
      return { ...state, nextId: id + 1, notes: [...state.notes, { id, title, body: action.body.trim(), done: false }] }
    }
    case "toggleNote":
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, done: !n.done } : n)) }
    case "openChat": {
      const existing = state.chats.find((c) => c.personId === action.personId)
      const chat = existing ?? { id, name: personById(action.personId).name, personId: action.personId, unread: 0, messages: [] }
      return {
        ...state,
        nextId: existing ? id : id + 1,
        chats: [{ ...chat, unread: 0 }, ...state.chats.filter((c) => c.id !== chat.id)],
      }
    }
    case "readChat":
      return { ...state, chats: state.chats.map((c) => (c.id === action.id ? { ...c, unread: 0 } : c)) }
    case "sendMessage": {
      const text = action.text.trim()
      if (!text) return state
      const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
      return {
        ...state,
        nextId: id + 1,
        chats: state.chats.map((c) => (c.id === action.chatId ? { ...c, messages: [...c.messages, { id, from: "me", text, time }] } : c)),
      }
    }
    case "addDoc": {
      const doc = { id, name: action.name, size: action.size, projectId: action.projectId, ownerId: "me", added: toISO(now) }
      return { ...state, nextId: id + 2, docs: [doc, ...state.docs], activity: log(state, id + 1, `added ${action.name}`, now) }
    }
    case "deleteDoc":
      return { ...state, docs: state.docs.filter((d) => d.id !== action.id) }
    case "replace":
      return action.state
    case "reset":
      return createSeed(now)
  }
}
