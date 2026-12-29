"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { EditProjectForm, TaskForm } from "@/components/demo/forms"
import { Notes, Schedule } from "@/components/demo/side-cards"
import { useStore } from "@/components/demo/store"
import { TaskColumns } from "@/components/demo/task-columns"
import { TaskDrawer } from "@/components/demo/task-drawer"
import { NO_FILTER, TaskFilters } from "@/components/demo/task-filters"
import { TaskRow } from "@/components/demo/task-row"
import { FilterNote, PageTitle, Segmented } from "@/components/demo/ui"
import { format } from "@/lib/demo/dates"
import { ME } from "@/lib/demo/people"
import { isInRange, matches, sorted, stats, type Range, type Sort } from "@/lib/demo/selectors"

const VIEWS = [["list", "List"], ["columns", "Columns"]] as const
const RANGES = [["week", "This Week"], ["lastWeek", "Last Week"], ["month", "This Month"], ["all", "All"]] as const

export default function TasksPage() {
  const { state, dispatch, today } = useStore()
  const router = useRouter()
  const params = useSearchParams()
  const [range, setRange] = useState<Range>("week")
  const [view, setView] = useState<"list" | "columns">("list")
  const [filters, setFilters] = useState(NO_FILTER)
  const [sort, setSort] = useState<Sort>("due")
  const [creating, setCreating] = useState(false)
  const [editingProject, setEditingProject] = useState(false)
  const [title, setTitle] = useState("")

  const project = state.projects.find((p) => p.id === Number(params.get("project")))
  const openTask = state.tasks.find((t) => t.id === Number(params.get("task")))
  const base = project ? `/tasks?project=${project.id}` : "/tasks"
  // A project view lists everything in the project; the date ranges apply to the full board.
  const inView = state.tasks.filter((t) => (project ? t.projectId === project.id : isInRange(t, range, today)))
  const tasks = sorted(inView.filter((t) => matches(t, filters)), sort)
  const count = stats(state, today)
  const open = (id: number) => router.push(`${base}${project ? "&" : "?"}task=${id}`, { scroll: false })

  return (
    <>
      <PageTitle title={project?.name ?? "Tasks"} sub={format(today, { weekday: "long", month: "long", day: "numeric" })}
        action={<button type="button" className="ui-btn" onClick={() => setCreating(true)}>+ New Task</button>} />

      <dl className="grid grid-cols-4 gap-1.5 md:gap-3">
        {([[count.todo, "to do"], [count.doing, "in progress"], [count.doneThisWeek, "done this week"], [count.overdue, "overdue"]] as const).map(([n, label]) => (
          <div key={label} className="ui-card flex flex-col items-center px-1 py-2 text-center text-[11px] text-gray-600 lg:flex-row lg:items-baseline lg:gap-2 lg:px-4 lg:py-3 lg:text-sm">
            <dt className="order-2">{label}</dt>
            <dd className="order-1 text-xl font-bold text-gray-900 lg:text-2xl">{n}</dd>
          </div>
        ))}
      </dl>

      {project && (
        <FilterNote text={`${inView.length} ${inView.length === 1 ? "task" : "tasks"} in this project`} onClear={() => router.push("/tasks")}>
          <button type="button" className="ui-ghost" onClick={() => setEditingProject(true)}>Edit project</button>
        </FilterNote>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="ui-card">
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 md:px-5">
            <h2 className="text-lg font-bold">{project ? "All tasks" : "Board"}</h2>
            <div className="flex max-w-full flex-wrap gap-2">
              <Segmented label="View" value={view} options={VIEWS} onChange={setView} />
              {!project && <Segmented label="Date range" value={range} options={RANGES} onChange={setRange} />}
            </div>
          </div>
          <form className="flex gap-2 px-3.5 pb-3.5 md:px-5" onSubmit={async (event) => {
            event.preventDefault()
            const typed = title
            setTitle("")
            if (range === "lastWeek") setRange("week")
            setFilters(NO_FILTER)
            const saved = await dispatch({ type: "addTask", title: typed, description: "", assigneeId: ME.id, projectId: project?.id ?? state.projects[0].id, due: today, priority: "medium" })
            if (!saved) setTitle((now) => now || typed)
          }}>
            <input className="ui-field" aria-label="New task" placeholder={state.projects.length ? "Add a task and press Enter" : "Create a project first"} disabled={!state.projects.length} required pattern=".*\S.*" title="Type a task first" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
            <button type="submit" className="ui-ghost !min-h-10" disabled={!state.projects.length}>Add</button>
          </form>
          <TaskFilters filters={filters} sort={sort} onFilter={setFilters} onSort={setSort} />
          {view === "columns" ? <TaskColumns tasks={tasks} onOpen={open} /> : (
            <ul>
              {tasks.map((task) => <TaskRow key={task.id} task={task} onOpen={() => open(task.id)} />)}
            </ul>
          )}
          {tasks.length === 0 && view === "list" && <p className="ui-row text-gray-500">{inView.length ? "No task matches these filters." : "No tasks here yet."}</p>}
        </section>
        <div className="flex min-w-0 flex-col gap-4">
          <Schedule onOpen={open} />
          <Notes />
        </div>
      </div>

      {creating && (
        <TaskForm projectId={project?.id} onClose={() => setCreating(false)}
          onSaved={(due) => {
            setFilters(NO_FILTER)
            if (!isInRange({ due, status: "pending" }, range, today)) setRange("all")
          }} />
      )}
      {editingProject && project && <EditProjectForm project={project} onClose={() => setEditingProject(false)} onDeleted={() => router.replace("/tasks")} />}
      {openTask && <TaskDrawer task={openTask} onClose={() => router.replace(base, { scroll: false })} />}
    </>
  )
}
