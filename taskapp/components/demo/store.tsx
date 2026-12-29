"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { createClient, optimistic, type Action } from "@/lib/demo/api"
import { toISO } from "@/lib/demo/dates"
import type { State } from "@/lib/demo/types"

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
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [client] = useState(() => createClient({
    base: process.env.NEXT_PUBLIC_API_URL,
    fetch: (input, init) => fetch(input, init),
    storage: () => window.localStorage,
    now: () => new Date(),
  }))
  // The last state the server confirmed, and the queue that keeps changes in order.
  const current = useRef<State | null>(null)
  const queue = useRef(Promise.resolve(true))

  const show = (next: State) => {
    current.current = next
    setState(next)
  }

  useEffect(() => {
    let stale = false
    client.load().then(
      (next) => { if (!stale) show(next) },
      (reason) => { if (!stale) setError(explain(reason)) },
    )
    return () => { stale = true }
  }, [client, attempt])

  const dispatch = (action: Action) => {
    setState((shown) => shown && optimistic(shown, action, toISO(new Date())))
    queue.current = queue.current.then(async () => {
      if (!current.current) return false
      let saved = true
      try {
        if (!(await client.perform(action, current.current))) return true
        setError(null)
      } catch (reason) {
        saved = false
        console.error("Taskify: change was not saved", reason)
        setError(explain(reason))
      }
      // Reload even after a failure, so the screen shows what the server really holds.
      try {
        show(await client.load())
      } catch (reason) {
        saved = false
        console.error("Taskify: demo could not be reloaded", reason)
        setState(current.current)
        setError(explain(reason))
      }
      return saved
    })
    return queue.current
  }

  if (!state) {
    if (!error) return <p className="p-6 text-gray-500">Loading the demo…</p>
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-4 p-8">
        <h1 className="text-2xl font-bold">The demo didn&apos;t load.</h1>
        <p className="text-gray-600">{error}</p>
        <button type="button" className="ui-btn" onClick={() => { setError(null); setAttempt((n) => n + 1) }}>Try again</button>
      </div>
    )
  }

  return (
    <StoreContext.Provider value={{ state, dispatch, error, clearError: () => setError(null), today: toISO(new Date()) }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore must be used inside StoreProvider")
  return store
}
