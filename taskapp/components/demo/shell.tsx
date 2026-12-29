"use client"

import { CircleCheck, FileText, FolderKanban, MessageSquare, Users } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import { ME } from "@/lib/demo/people"
import { progress } from "@/lib/demo/selectors"
import type { Problem } from "@/lib/demo/storage"
import { NewProjectForm } from "./forms"
import { Actions, Modal } from "./modal"
import { Search } from "./search"
import { useStore } from "./store"
import { Avatar } from "./ui"

const PAGES = [
  ["/tasks", "My Task", CircleCheck],
  ["/projects", "Projects", FolderKanban],
  ["/people", "People", Users],
  ["/chats", "Chats", MessageSquare],
  ["/documents", "Documents", FileText],
] as const

const PROBLEMS: Record<Exclude<Problem, null>, string> = {
  unreadable: "Your saved demo data couldn't be read, so the sample data was restored.",
  blocked: "Your browser blocks storage, so changes will be lost when you leave.",
  unsaved: "Your latest changes couldn't be saved. Your browser's storage may be full.",
}

export function Shell({ children }: { children: ReactNode }) {
  const { state, dispatch, problem } = useStore()
  const path = usePathname()
  const [dialog, setDialog] = useState<"project" | "reset" | null>(null)

  const sample = (
    <p>
      Sample data. Changes stay in your browser.{" "}
      <button type="button" className="font-semibold text-blue-600" onClick={() => setDialog("reset")}>Reset demo</button>
    </p>
  )

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-sm">
      <header className="flex min-h-14 items-center gap-5 border-b bg-white px-4 py-3 md:min-h-16 md:px-6">
        <Link href="/" className="text-xl font-bold md:text-[22px]">Taskify</Link>
        <nav aria-label="Main" className="hidden gap-2 md:flex">
          {PAGES.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`flex min-h-9 items-center gap-2 rounded-lg px-3 font-medium lg:px-4 ${path === href ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:bg-gray-100"}`}>
              <Icon className="hidden h-4 w-4 lg:block" aria-hidden />{label}
            </Link>
          ))}
        </nav>
        <Search />
        <span className="ml-auto md:ml-0"><Avatar id={ME.id} /></span>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-[232px] flex-none flex-col gap-3 border-r bg-white p-4 md:flex">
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
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-4 [overflow-wrap:anywhere] p-4 pb-24 md:gap-5 md:p-6">
          {problem && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">{PROBLEMS[problem]}</p>}
          <div className="text-xs text-gray-600 md:hidden">{sample}</div>
          {children}
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t bg-white px-1 pb-2.5 pt-1.5 md:hidden">
        {PAGES.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${path === href ? "bg-blue-100 text-blue-700" : "text-gray-600"}`}>
            <Icon className="h-4 w-4" aria-hidden />{label}
          </Link>
        ))}
      </nav>

      {dialog === "project" && <NewProjectForm onClose={() => setDialog(null)} />}
      {dialog === "reset" && (
        <Modal title="Reset the demo?" onClose={() => setDialog(null)}>
          <form className="flex flex-col gap-3.5" onSubmit={(event) => {
            event.preventDefault()
            dispatch({ type: "reset" })
            setDialog(null)
          }}>
            <p>Your changes in this browser will be replaced by the sample data.</p>
            <Actions submit="Reset" onCancel={() => setDialog(null)} />
          </form>
        </Modal>
      )}
    </div>
  )
}
