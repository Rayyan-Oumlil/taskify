"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { createClient, optimistic, type Action } from "@/lib/demo/api"
import { toISO } from "@/lib/demo/dates"
import type { State } from "@/lib/demo/types"
import { Skeleton } from "./frame"

interface Store {
  state: State
  /** Resolves to false when the change could not be saved. */
  dispatch: (action: Action) => Promise<boolean>
  today: string
  error: string | null
  clearError: () => void
  /** The last deletion, while it can still be undone. */
  undo: { text: string; run: () => void; close: () => void } | null
  contents: (docId: number) => Promise<Blob>
}

const UNDO_SECONDS = 10

/** What brings a deleted row back, or null when the change is not a deletion that can be undone. */
function inverse(action: Action, state: State): { text: string; action: Action } | null {
  if (action.type === "deleteTask") {
    const task = state.tasks.find((t) => t.id === action.id)
    return task ? { text: `Deleted “${task.title}”`, action: { type: "restoreTask", task } } : null
  }
  if (action.type === "deleteDoc") {
    const doc = state.docs.find((d) => d.id === action.id)
    return doc ? { text: `Deleted ${doc.name}`, action: { type: "restoreDoc", doc } } : null
  }
  return null
}

const StoreContext = createContext<Store | null>(null)

const explain = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.")

export function StoreProvider({ children }: { children: ReactNode }) {
  // What the server last confirmed, and the changes still on their way to it. The screen
  // shows both together, so a change appears at once and a failed one disappears again.
  const [{ confirmed, waiting }, setView] = useState<{ confirmed: State | null; waiting: readonly Action[] }>({ confirmed: null, waiting: [] })
  const [error, setError] = useState<string | null>(null)
  const [removed, setRemoved] = useState<{ text: string; action: Action } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const today = toISO(new Date())
  const state = confirmed && waiting.reduce((shown, action) => optimistic(shown, action, today), confirmed)
  const [client] = useState(() => createClient({
    base: process.env.NEXT_PUBLIC_API_URL,
    fetch: (input, init) => fetch(input, init),
    storage: () => window.localStorage,
    now: () => new Date(),
  }))
  // Changes are sent one after the other, in order.
  const current = useRef<State | null>(null)
  const queue = useRef(Promise.resolve(true))

  useEffect(() => {
    let stale = false
    client.load().then(
      (next) => {
        if (stale) return
        current.current = next
        setView({ confirmed: next, waiting: [] })
      },
      (reason) => { if (!stale) setError(explain(reason)) },
    )
    return () => { stale = true }
  }, [client, attempt])

  useEffect(() => {
    if (!removed) return
    const timer = setTimeout(() => setRemoved(null), UNDO_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [removed])

  const dispatch = (action: Action) => {
    const back = state && inverse(action, state)
    if (back) setRemoved(back)
    setView((view) => ({ ...view, waiting: [...view.waiting, action] }))
    queue.current = queue.current.then(async () => {
      let saved = true
      let reload = true
      try {
        saved = reload = current.current !== null && (await client.perform(action, current.current))
        if (saved) setError(null)
      } catch (reason) {
        saved = false
        console.error("Taskify: change was not saved", reason)
        setError(explain(reason))
        setRemoved((shown) => (shown === back ? null : shown))
      }
      // Reload even after a failure, so the screen shows what the server really holds.
      try {
        if (reload) current.current = await client.load()
      } catch (reason) {
        saved = false
        console.error("Taskify: demo could not be reloaded", reason)
        setError(explain(reason))
      }
      const next = current.current
      setView((view) => ({ confirmed: next, waiting: view.waiting.filter((other) => other !== action) }))
      return saved
    })
    return queue.current
  }

  if (!state) {
    if (!error) return <Skeleton />
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-4 p-8">
        <h1 className="text-2xl font-bold">The demo didn&apos;t load.</h1>
        <p className="text-gray-600">{error}</p>
        <button type="button" className="ui-btn" onClick={() => { setError(null); setAttempt((n) => n + 1) }}>Try again</button>
      </div>
    )
  }

  const undo = removed && {
    text: removed.text,
    run: () => {
      setRemoved(null)
      dispatch(removed.action)
    },
    close: () => setRemoved(null),
  }

  return (
    <StoreContext.Provider value={{ state, dispatch, error, clearError: () => setError(null), today, undo, contents: client.contents }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore must be used inside StoreProvider")
  return store
}
