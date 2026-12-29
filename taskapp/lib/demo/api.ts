import { toISO } from "./dates.ts"
import { personById } from "./people.ts"
import type { Activity, Chat, Doc, Message, Note, Project, State, Status, Task } from "./types.ts"

export const SESSION_KEY = "taskify-session"

export type TaskFields = Pick<Task, "title" | "description" | "assigneeId" | "projectId" | "due">

export type Action =
  | ({ type: "addTask" } & TaskFields)
  | { type: "updateTask"; id: number; changes: Partial<TaskFields & { status: Status }> }
  | { type: "deleteTask"; id: number }
  | { type: "addProject"; name: string }
  | { type: "renameProject"; id: number; name: string }
  | { type: "deleteProject"; id: number }
  | { type: "addNote"; title: string; body: string }
  | { type: "checkNote"; id: number; done: boolean }
  | { type: "deleteNote"; id: number }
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
interface ApiState { tasks: ApiTask[]; notes: Note[]; projects: ApiProject[]; chats: ApiChat[]; documents: ApiDoc[]; notifications: ApiActivity[] }

class Expired extends Error {
  constructor() { super("Your demo expired, so a new one was started. Please try again.") }
}

function messageTime(iso: string, now: Date) {
  const at = new Date(iso)
  return toISO(at) === toISO(now)
    ? at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : at.toLocaleDateString("en-US", { weekday: "short" })
}

const STATUS_VERB: Record<Status, (title: string) => string> = {
  pending: (title) => `reopened “${title}”`,
  "in-progress": (title) => `moved “${title}” to In Progress`,
  completed: (title) => `completed “${title}”`,
}

/** Rows the server has not confirmed yet get a negative id. The screen shows them but does not let you act on them. */
export const isSaving = ({ id }: { id: number }) => id < 0
const tempId = (rows: readonly { id: number }[]) => Math.min(0, ...rows.map((row) => row.id)) - 1

/** What a change looks like before the server answers, so the screen does not wait for the network. */
export function optimistic(state: State, action: Action, today: string): State {
  const without = <T extends { id: number }>(rows: T[], id: number) => rows.filter((row) => row.id !== id)
  const edit = <T extends { id: number }>(rows: T[], id: number, change: (row: T) => T) => rows.map((row) => (row.id === id ? change(row) : row))
  switch (action.type) {
    case "addTask": {
      const { type: _, ...fields } = action
      if (!fields.title.trim()) return state
      return { ...state, tasks: [...state.tasks, { ...fields, id: tempId(state.tasks), status: "pending" }] }
    }
    case "updateTask":
      return {
        ...state,
        tasks: edit(state.tasks, action.id, (task) => {
          const { completedAt, ...rest } = { ...task, ...action.changes }
          return rest.status === "completed" ? { ...rest, completedAt: completedAt ?? today } : rest
        }),
      }
    case "deleteTask":
      return { ...state, tasks: without(state.tasks, action.id) }
    case "renameProject":
      return { ...state, projects: edit(state.projects, action.id, (project) => ({ ...project, name: action.name.trim() || project.name })) }
    case "deleteProject":
      return {
        ...state,
        projects: without(state.projects, action.id),
        tasks: state.tasks.filter((t) => t.projectId !== action.id),
        docs: state.docs.filter((d) => d.projectId !== action.id),
      }
    case "addNote":
      if (!action.title.trim()) return state
      return { ...state, notes: [...state.notes, { id: tempId(state.notes), title: action.title, body: action.body, done: false }] }
    case "checkNote":
      return { ...state, notes: edit(state.notes, action.id, (note) => ({ ...note, done: action.done })) }
    case "deleteNote":
      return { ...state, notes: without(state.notes, action.id) }
    case "openChat": {
      if (state.chats.some((c) => c.personId === action.personId)) return state
      const chat: Chat = { id: tempId(state.chats), name: personById(action.personId).name, personId: action.personId, unread: 0, messages: [] }
      return { ...state, chats: [chat, ...state.chats] }
    }
    case "readChat":
      return { ...state, chats: edit(state.chats, action.id, (chat) => ({ ...chat, unread: 0 })) }
    case "sendMessage": {
      if (!action.text.trim()) return state
      return {
        ...state,
        chats: edit(state.chats, action.chatId, (chat) => {
          const message: Message = { id: tempId(chat.messages), from: "me", text: action.text.trim(), time: "Sending…" }
          return { ...chat, messages: [...chat.messages, message] }
        }),
      }
    }
    case "deleteDoc":
      return { ...state, docs: without(state.docs, action.id) }
    case "addProject":
    case "addDoc":
    case "reset":
      return state
  }
}

export function createClient({ base, fetch: request, storage, now }: Options) {
  // Kept here as well so a browser that blocks storage still works for the visit.
  let session: Session | null = null
  let starting: Promise<ApiState> | null = null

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
        // Without a token there are no custom headers at all, which spares the browser a
        // permission request (CORS preflight) on the very first call.
        headers: token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
        // A change still reaches the server when the visitor leaves the page right after making it.
        keepalive: method !== "GET",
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

  async function start(): Promise<ApiState> {
    const { state, ...created } = await send<Session & { state: ApiState }>("POST", "/session", null, { today: toISO(now()) })
    session = created
    try {
      storage().setItem(SESSION_KEY, JSON.stringify(session))
    } catch (error) {
      console.error("Taskify: browser storage is blocked, the demo will not be remembered", error)
    }
    return state
  }

  function active(): Session | null {
    const current = saved()
    return current && current.expiresAt > now().getTime() ? (session = current) : null
  }

  async function read(): Promise<ApiState> {
    const current = active()
    if (current) {
      try {
        return await send<ApiState>("GET", "/state", current.token)
      } catch (error) {
        if (!(error instanceof Expired)) throw error
      }
    }
    // Two callers at once must share one new workspace.
    starting ??= start().finally(() => (starting = null))
    return starting
  }

  async function call(method: string, path: string, body?: unknown) {
    const current = active()
    if (!current) {
      forget()
      throw new Expired()
    }
    await send(method, path, current.token, body)
  }
  const note = (message: string) => call("POST", "/notifications", { message })

  function toState({ tasks, notes, projects, chats, documents, notifications }: ApiState): State {
    return {
      notes,
      tasks: tasks.map(({ assignee, completedOn, ...t }) => ({ ...t, assigneeId: assignee, ...(completedOn ? { completedAt: completedOn } : {}) })),
      projects: projects.map(({ color, ...p }): Project => ({ ...p, dot: color })),
      chats: chats.map(({ person, messages, ...c }): Chat => ({
        ...c,
        ...(person ? { personId: person } : {}),
        messages: messages.map((m) => ({ id: m.id, from: m.sender, text: m.content, time: messageTime(m.createdAt, now()), ...(m.attachment ? { file: m.attachment } : {}) })),
      })),
      docs: documents.map(({ owner, ...d }) => ({ ...d, ownerId: owner })),
      activity: notifications.map((a): Activity => ({ id: a.id, personId: a.actor, text: a.message, at: Date.parse(a.createdAt) })),
    }
  }

  return {
    load: async (): Promise<State> => toState(await read()),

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
        case "updateTask": {
          const task = state.tasks.find((t) => t.id === action.id)
          if (!task) return false
          const { assigneeId, ...changes } = action.changes
          await call("PUT", `/tasks/${task.id}`, { ...changes, ...(assigneeId ? { assignee: assigneeId } : {}), today: toISO(now()) })
          const title = changes.title?.trim() ?? task.title
          await note(changes.status && changes.status !== task.status ? STATUS_VERB[changes.status](title) : `edited “${title}”`)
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
          await note(`created the project ${name}`)
          return true
        }
        case "renameProject": {
          const name = action.name.trim()
          if (!name) return false
          await call("PUT", `/projects/${action.id}`, { name })
          return true
        }
        case "deleteProject": {
          const project = state.projects.find((p) => p.id === action.id)
          if (!project) return false
          await call("DELETE", `/projects/${project.id}`)
          await note(`deleted the project ${project.name}`)
          return true
        }
        case "addNote": {
          const title = action.title.trim()
          if (!title) return false
          await call("POST", "/notes", { title, body: action.body.trim() })
          return true
        }
        case "checkNote":
          await call("PUT", `/notes/${action.id}`, { done: action.done })
          return true
        case "deleteNote":
          await call("DELETE", `/notes/${action.id}`)
          return true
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
