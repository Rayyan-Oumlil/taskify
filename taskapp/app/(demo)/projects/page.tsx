"use client"

import { Pencil } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { ActivityList } from "@/components/demo/activity"
import { EditProjectForm, NewProjectForm } from "@/components/demo/forms"
import { useStore } from "@/components/demo/store"
import { Avatar, PageTitle } from "@/components/demo/ui"
import { dueLabel } from "@/lib/demo/dates"
import { progress } from "@/lib/demo/selectors"

export default function ProjectsPage() {
  const { state, today } = useStore()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const edited = state.projects.find((p) => p.id === editing)

  return (
    <>
      <PageTitle title="Projects" sub="Manage all your projects and track their progress"
        action={<button type="button" className="ui-btn" onClick={() => setCreating(true)}>+ New Project</button>} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        {state.projects.map((project) => {
          const { total, done, percent } = progress(state, project.id)
          const tasks = state.tasks.filter((t) => t.projectId === project.id)
          const next = tasks.filter((t) => t.status !== "completed").sort((a, b) => a.due.localeCompare(b.due))[0]
          return (
            <article key={project.id} className="ui-card relative flex flex-col gap-3.5 p-5 hover:shadow-md">
              <span className="flex items-center gap-2.5">
                <span className="h-3 w-3 flex-none rounded-full" style={{ background: project.dot }} />
                <h2 className="min-w-0 flex-1 break-words text-base font-bold">
                  <Link href={`/tasks?project=${project.id}`} className="after:absolute after:inset-0 after:rounded-xl">{project.name}</Link>
                </h2>
                <button type="button" className="ui-icon relative -my-2 -mr-2" aria-label={`Edit ${project.name}`} onClick={() => setEditing(project.id)}><Pencil className="h-4 w-4" aria-hidden /></button>
              </span>
              <span className="text-gray-500">{total} {total === 1 ? "task" : "tasks"} · {done} done</span>
              <span className="block h-2 overflow-hidden rounded bg-gray-100"><span className="block h-full bg-blue-600" style={{ width: `${percent}%` }} /></span>
              <span className="text-[13px] text-gray-600">{next ? `Next: ${next.title} · ${dueLabel(next.due, today)}` : "Nothing open"}</span>
              <span className="flex min-h-8">{[...new Set(tasks.map((t) => t.assigneeId))].map((id) => <Avatar key={id} id={id} />)}</span>
            </article>
          )
        })}
        <button type="button" className="ui-card min-h-[120px] border-dashed font-semibold text-gray-600" onClick={() => setCreating(true)}>+ New project</button>
      </div>

      <section className="ui-card">
        <h2 className="px-5 py-4 text-lg font-bold">Recent activity</h2>
        <ActivityList items={state.activity.slice(0, 5)} />
      </section>

      {edited && <EditProjectForm project={edited} onClose={() => setEditing(null)} />}
      {creating && <NewProjectForm onClose={() => setCreating(false)} />}
    </>
  )
}
