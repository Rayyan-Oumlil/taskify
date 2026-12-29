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
}

const StoreContext = createContext<Store | null>(null)

const explain = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.")

export function StoreProvider({ children }: { children: ReactNode }) {
  // What the server last confirmed, and the changes still on their way to it. The screen
  // shows both together, so a change appears at once and a failed one disappears again.
  const [{ confirmed, waiting }, setView] = useState<{ confirmed: State | null; waiting: readonly Action[] }>({ confirmed: null, waiting: [] })
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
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

  const dispatch = (action: Action) => {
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

  const today = toISO(new Date())
  const state = confirmed && waiting.reduce((shown, action) => optimistic(shown, action, today), confirmed)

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

  return (
    <StoreContext.Provider value={{ state, dispatch, error, clearError: () => setError(null), today }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore must be used inside StoreProvider")
  return store
}
