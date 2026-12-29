import { toISO } from "./dates.ts"
import { personById } from "./people.ts"
import type { Activity, Chat, Doc, Note, Project, State, Task } from "./types.ts"

export const SESSION_KEY = "taskify-session"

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
  | { type: "reset" }

const DOTS = ["#F472B6", "#4ADE80", "#60A5FA", "#FBBF24", "#A78BFA", "#F87171"]

interface Session { token: string; expiresAt: number }
interface Options {
  base: string | undefined
  fetch: typeof fetch
  storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">
  now: () => Date
}

interface ApiTask extends Omit<Task, "assigneeId" | "completedAt"> { assignee: string; completedOn?: string }
interface ApiChat {
  id: number; name: string; person?: string; unread: number
  messages: { id: number; sender: string; content: string; attachment?: string; createdAt: string }[]
}
interface ApiDoc extends Omit<Doc, "ownerId"> { owner: string }
interface ApiProject { id: number; name: string; color: string }
interface ApiActivity { id: number; actor: string; message: string; createdAt: string }

class Expired extends Error {
  constructor() { super("Your demo expired, so a new one was started. Please try again.") }
}

function messageTime(iso: string, now: Date) {
  const at = new Date(iso)
  return toISO(at) === toISO(now)
    ? at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : at.toLocaleDateString("en-US", { weekday: "short" })
}

/** The change a tick makes, applied before the server answers so the checkbox does not lag. */
export function optimistic(state: State, action: Action, today: string): State {
  if (action.type === "toggleTask") {
    return {
      ...state,
      tasks: state.tasks.map((t) => {
        if (t.id !== action.id) return t
        const { completedAt: _, ...open } = t
        return t.status === "completed" ? { ...open, status: "pending" as const } : { ...open, status: "completed" as const, completedAt: today }
      }),
    }
  }
  if (action.type === "toggleNote") {
    return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, done: !n.done } : n)) }
  }
  return state
}

export function createClient({ base, fetch: request, storage, now }: Options) {
  // Kept here as well so a browser that blocks storage still works for the visit.
  let session: Session | null = null
  let starting: Promise<Session> | null = null

  function saved(): Session | null {
    if (session) return session
    try {
      const value: unknown = JSON.parse(storage().getItem(SESSION_KEY) ?? "null")
      const s = value as Partial<Session> | null
      return s && typeof s.token === "string" && typeof s.expiresAt === "number" ? (s as Session) : null
    } catch (error) {
      console.error("Taskify: saved session could not be read", error)
      return null
    }
  }

  function forget() {
    session = null
    try {
      storage().removeItem(SESSION_KEY)
    } catch (error) {
      console.error("Taskify: session could not be cleared", error)
    }
  }

  async function send<T>(method: string, path: string, token: string | null, body?: unknown): Promise<T> {
    if (!base) throw new Error("NEXT_PUBLIC_API_URL is not set")
    let response: Response
    try {
      response = await request(`${base.replace(/\/$/, "")}${path}`, {
        method,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15_000),
      })
    } catch (error) {
      console.error(`Taskify: ${method} ${path} failed`, error)
      throw new Error("Couldn't reach the server.")
    }
    if (response.status === 401) {
      forget()
      throw new Expired()
    }
    const data: unknown = await response.json().catch(() => null)
    if (!response.ok || data === null) {
      const reason = (data as { error?: string } | null)?.error ?? `status ${response.status}`
      throw new Error(`The server said: ${reason}.`)
    }
    return data as T
  }

  async function start(): Promise<Session> {
    const current = saved()
    if (current && current.expiresAt > now().getTime()) return (session = current)
    starting ??= send<Session>("POST", "/session", null, { today: toISO(now()) }).finally(() => (starting = null))
    session = await starting
    try {
      storage().setItem(SESSION_KEY, JSON.stringify(session))
    } catch (error) {
      console.error("Taskify: browser storage is blocked, the demo will not be remembered", error)
    }
    return session
  }

  const call = async <T>(method: string, path: string, body?: unknown) => send<T>(method, path, (await start()).token, body)
  const note = (message: string) => call("POST", "/notifications", { message })

  async function read(): Promise<State> {
    await start()
    const [tasks, notes, projects, chats, docs, activity] = await Promise.all([
      call<ApiTask[]>("GET", "/tasks"),
      call<Note[]>("GET", "/notes"),
      call<ApiProject[]>("GET", "/projects"),
      call<ApiChat[]>("GET", "/chats"),
      call<ApiDoc[]>("GET", "/documents"),
      call<ApiActivity[]>("GET", "/notifications"),
    ])
    return {
      notes,
      tasks: tasks.map(({ assignee, completedOn, ...t }) => ({ ...t, assigneeId: assignee, ...(completedOn ? { completedAt: completedOn } : {}) })),
      projects: projects.map(({ color, ...p }): Project => ({ ...p, dot: color })),
      chats: chats.map(({ person, messages, ...c }): Chat => ({
        ...c,
        ...(person ? { personId: person } : {}),
        messages: messages.map((m) => ({ id: m.id, from: m.sender, text: m.content, time: messageTime(m.createdAt, now()), ...(m.attachment ? { file: m.attachment } : {}) })),
      })),
      docs: docs.map(({ owner, ...d }) => ({ ...d, ownerId: owner })),
      activity: activity.map((a): Activity => ({ id: a.id, personId: a.actor, text: a.message, at: Date.parse(a.createdAt) })),
    }
  }

  return {
    async load(): Promise<State> {
      try {
        return await read()
      } catch (error) {
        if (error instanceof Expired) return read()
        throw error
      }
    },

    /** Sends one change. Resolves to false when there was nothing to send. */
    async perform(action: Action, state: State): Promise<boolean> {
      switch (action.type) {
        case "addTask": {
          const title = action.title.trim()
          if (!title) return false
          await call("POST", "/tasks", { title, description: action.description.trim(), assignee: action.assigneeId, projectId: action.projectId, due: action.due })
          await note(`added “${title}”`)
          return true
        }
        case "toggleTask": {
          const task = state.tasks.find((t) => t.id === action.id)
          if (!task) return false
          const done = task.status !== "completed"
          await call("PUT", `/tasks/${task.id}`, { status: done ? "completed" : "pending", today: toISO(now()) })
          await note(`${done ? "completed" : "reopened"} “${task.title}”`)
          return true
        }
        case "deleteTask": {
          const task = state.tasks.find((t) => t.id === action.id)
          if (!task) return false
          await call("DELETE", `/tasks/${task.id}`)
          await note(`deleted “${task.title}”`)
          return true
        }
        case "addProject": {
          const name = action.name.trim()
          if (!name) return false
          await call("POST", "/projects", { name, color: DOTS[state.projects.length % DOTS.length] })
          return true
        }
        case "addNote": {
          const title = action.title.trim()
          if (!title) return false
          await call("POST", "/notes", { title, body: action.body.trim() })
          return true
        }
        case "toggleNote": {
          const item = state.notes.find((n) => n.id === action.id)
          if (!item) return false
          await call("PUT", `/notes/${item.id}`, { done: !item.done })
          return true
        }
        case "openChat":
          await call("POST", "/chats", { person: action.personId, name: personById(action.personId).name })
          return true
        case "readChat":
          if (!state.chats.some((c) => c.id === action.id && c.unread > 0)) return false
          await call("PUT", `/chats/${action.id}/read`)
          return true
        case "sendMessage": {
          const content = action.text.trim()
          if (!content) return false
          await call("POST", `/chats/${action.chatId}/messages`, { content })
          return true
        }
        case "addDoc":
          await call("POST", "/documents", { name: action.name, size: action.size, projectId: action.projectId, added: toISO(now()) })
          await note(`added ${action.name}`)
          return true
        case "deleteDoc":
          await call("DELETE", `/documents/${action.id}`)
          return true
        case "reset":
          forget()
          return true
      }
    },
  }
}
