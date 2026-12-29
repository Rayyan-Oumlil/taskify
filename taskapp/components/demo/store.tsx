"use client"

import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from "react"
import { toISO } from "@/lib/demo/dates"
import { reduce, type Action } from "@/lib/demo/reducer"
import { loadState, STORAGE_KEY, type Problem } from "@/lib/demo/storage"
import type { State } from "@/lib/demo/types"

interface Store { state: State; dispatch: Dispatch<Action>; today: string; problem: Problem }

const StoreContext = createContext<Store | null>(null)

const root = (state: State | null, action: Action): State | null =>
  action.type === "replace" ? action.state : state && reduce(state, action)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(root, null)
  const [problem, setProblem] = useState<Problem>(null)

  useEffect(() => {
    // Reading `window.localStorage` itself throws when the browser blocks storage.
    const loaded = loadState({ getItem: (key) => window.localStorage.getItem(key) }, new Date())
    setProblem(loaded.problem)
    dispatch({ type: "replace", state: loaded.state })
  }, [])

  useEffect(() => {
    if (!state) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      console.error("Taskify: changes could not be saved", error)
      setProblem((current) => current ?? "unsaved")
    }
  }, [state])

  if (!state) return <p className="p-6 text-gray-500">Loading the demo…</p>

  return <StoreContext.Provider value={{ state, dispatch, problem, today: toISO(new Date()) }}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore must be used inside StoreProvider")
  return store
}
