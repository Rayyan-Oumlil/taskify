"use client"

import { Bell, Search as SearchIcon, X } from "lucide-react"
import Link from "next/link"
import { useState, type ReactNode } from "react"
import { ME } from "@/lib/demo/people"
import { progress } from "@/lib/demo/selectors"
import { ActivityList } from "./activity"
import { NewProjectForm } from "./forms"
import { Frame } from "./frame"
import { Actions, Modal } from "./modal"
import { Search } from "./search"
import { useStore } from "./store"
import { Avatar } from "./ui"

export function Shell({ children }: { children: ReactNode }) {
  const { state, dispatch, error, clearError, undo } = useStore()
  const [dialog, setDialog] = useState<"project" | "reset" | "activity" | null>(null)
  const [searching, setSearching] = useState(false)

  const sample = (
    <p>
      Sample data in a private workspace, kept for 7 days.{" "}
      <button type="button" className="font-semibold text-blue-600" onClick={() => setDialog("reset")}>Reset demo</button>
    </p>
  )

  const tools = (
    <>
      <button type="button" className="ui-icon ml-auto md:hidden" aria-label="Search" aria-expanded={searching} onClick={() => setSearching(!searching)}><SearchIcon className="h-[18px] w-[18px]" aria-hidden /></button>
      <Search open={searching} onDone={() => setSearching(false)} />
      <button type="button" className="ui-icon" aria-label="Recent activity" title="Recent activity" onClick={() => setDialog("activity")}><Bell className="h-[18px] w-[18px]" aria-hidden /></button>
      <Avatar id={ME.id} />
    </>
  )

  const sidebar = (
    <>
      <h2 className="font-semibold">Projects</h2>
      {state.projects.map((project) => {
        const { percent } = progress(state, project.id)
        return (
          <Link key={project.id} href={`/tasks?project=${project.id}`} className="flex flex-col gap-1.5 text-gray-600 hover:text-gray-900">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 flex-none rounded-full" style={{ background: project.dot }} />
              <span className="truncate">{project.name}</span>
              <span className="ml-auto text-xs text-gray-500">{percent}%</span>
            </span>
            <span className="block h-1 overflow-hidden rounded bg-gray-100"><span className="block h-full bg-blue-600" style={{ width: `${percent}%` }} /></span>
          </Link>
        )
      })}
      <button type="button" className="ui-ghost" onClick={() => setDialog("project")}>+ Project</button>
      <div className="mt-auto rounded-lg border bg-gray-50 p-2.5 text-xs leading-relaxed text-gray-600">{sample}</div>
    </>
  )

  return (
    <Frame tools={tools} sidebar={sidebar} unread={state.chats.reduce((sum, chat) => sum + chat.unread, 0)}>
      {error && (
        <p role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">
          {error}
          <button type="button" className="font-semibold" onClick={clearError}>Dismiss</button>
        </p>
      )}
      <div className="text-xs text-gray-600 md:hidden">{sample}</div>
      {children}

      {undo && (
        <div role="status" className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center gap-2 rounded-lg bg-gray-900 py-2 pl-4 pr-2 text-sm text-white shadow-2xl md:bottom-6">
          <span className="min-w-0 flex-1 truncate">{undo.text}</span>
          <button type="button" className="min-h-10 rounded-md px-3 font-semibold text-blue-300 hover:bg-gray-800" onClick={undo.run}>Undo</button>
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-gray-800" aria-label="Close" onClick={undo.close}><X className="h-4 w-4" aria-hidden /></button>
        </div>
      )}

      {dialog === "project" && <NewProjectForm onClose={() => setDialog(null)} />}
      {dialog === "reset" && (
        <Modal title="Reset the demo?" onClose={() => setDialog(null)}>
          <form className="flex flex-col gap-3.5" onSubmit={(event) => {
            event.preventDefault()
            dispatch({ type: "reset" })
            setDialog(null)
          }}>
            <p>You will get a fresh workspace with the sample data. Your changes will be gone.</p>
            <Actions submit="Reset" onCancel={() => setDialog(null)} />
          </form>
        </Modal>
      )}
      {dialog === "activity" && (
        <Modal title="Recent activity" shape="side" onClose={() => setDialog(null)}>
          <ActivityList items={state.activity} />
        </Modal>
      )}
    </Frame>
  )
}
