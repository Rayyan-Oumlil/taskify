"use client"

import { useState, type FormEvent } from "react"
import { addDays } from "@/lib/demo/dates"
import { ME, TEAM } from "@/lib/demo/people"
import { MAX_FILE } from "@/lib/demo/api"
import type { Priority, Project, Status, Task } from "@/lib/demo/types"
import { Actions, Field, Modal } from "./modal"
import { useStore } from "./store"
import { PRIORITY, STATUS } from "./task-row"

const read = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  return (name: string) => String(data.get(name) ?? "")
}

const PRIORITIES = Object.entries(PRIORITY) as [Priority, (typeof PRIORITY)[Priority]][]
const STATUSES = Object.entries(STATUS) as [Status, (typeof STATUS)[Status]][]

/** Creates a task, or edits the one it is given. */
export function TaskForm({ task, projectId, onClose, onSaved }: { task?: Task; projectId?: number; onClose: () => void; onSaved?: (due: string) => void }) {
  const { state, dispatch, today } = useStore()
  if (state.projects.length === 0) return <NewProjectForm title="Create a project first" onClose={onClose} />
  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        const value = read(event)
        const fields = { title: value("title").trim(), description: value("description").trim(), assigneeId: value("assignee"), projectId: Number(value("project")), due: value("due"), priority: value("priority") as Priority }
        if (task) dispatch({ type: "updateTask", id: task.id, changes: { ...fields, status: value("status") as Status } })
        else dispatch({ type: "addTask", ...fields })
        onSaved?.(fields.due)
        onClose()
      }}>
        <Field label="Title"><input className="ui-field" name="title" required pattern=".*\S.*" maxLength={120} placeholder="What needs doing?" defaultValue={task?.title} /></Field>
        <Field label="Description"><textarea className="ui-field min-h-20 resize-none py-2" name="description" maxLength={1000} placeholder="Add detail (optional)" defaultValue={task?.description} /></Field>
        <div className="grid gap-3.5 md:grid-cols-2">
          <Field label="Assignee">
            <select className="ui-field" name="assignee" defaultValue={task?.assigneeId ?? ME.id}>{[ME, ...TEAM].map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
          <Field label="Project">
            <select className="ui-field" name="project" defaultValue={task?.projectId ?? projectId ?? state.projects[0].id}>{state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
          <Field label="Due"><input className="ui-field" type="date" name="due" required defaultValue={task?.due ?? today} min={addDays(today, -730)} max={addDays(today, 730)} /></Field>
          <Field label="Priority">
            <select className="ui-field" name="priority" defaultValue={task?.priority ?? "medium"}>{PRIORITIES.map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}</select>
          </Field>
          {task && (
            <Field label="Status">
              <select className="ui-field" name="status" defaultValue={task.status}>{STATUSES.map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}</select>
            </Field>
          )}
        </div>
        <Actions submit={task ? "Save changes" : "Create task"} onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function NewProjectForm({ title = "New project", onClose }: { title?: string; onClose: () => void }) {
  const { dispatch } = useStore()
  return (
    <Modal title={title} onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        dispatch({ type: "addProject", name: read(event)("name") })
        onClose()
      }}>
        <Field label="Name"><input className="ui-field" name="name" required pattern=".*\S.*" maxLength={60} /></Field>
        <Actions submit="Create project" onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function EditProjectForm({ project, onClose, onDeleted }: { project: Project; onClose: () => void; onDeleted?: () => void }) {
  const { state, dispatch } = useStore()
  const [deleting, setDeleting] = useState(false)
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
  const tasks = state.tasks.filter((t) => t.projectId === project.id).length
  const files = state.docs.filter((d) => d.projectId === project.id).length

  if (deleting) {
    return (
      <Modal title={`Delete ${project.name}?`} onClose={onClose}>
        <form className="flex flex-col gap-3.5" onSubmit={(event) => {
          event.preventDefault()
          dispatch({ type: "deleteProject", id: project.id })
          onClose()
          onDeleted?.()
        }}>
          <p>{tasks + files === 0 ? "It is empty." : `Its ${count(tasks, "task")} and ${count(files, "file")} will be deleted too.`} This can&apos;t be undone.</p>
          <Actions submit="Delete project" onCancel={() => setDeleting(false)} />
        </form>
      </Modal>
    )
  }
  return (
    <Modal title="Edit project" onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        dispatch({ type: "renameProject", id: project.id, name: read(event)("name") })
        onClose()
      }}>
        <Field label="Name"><input className="ui-field" name="name" required pattern=".*\S.*" maxLength={60} defaultValue={project.name} /></Field>
        <Actions submit="Save changes" onCancel={onClose} />
        <button type="button" className="ui-ghost self-start text-red-700" onClick={() => setDeleting(true)}>Delete project…</button>
      </form>
    </Modal>
  )
}

export function NewNoteForm({ onClose }: { onClose: () => void }) {
  const { dispatch } = useStore()
  return (
    <Modal title="New note" onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        const value = read(event)
        dispatch({ type: "addNote", title: value("title"), body: value("body") })
        onClose()
      }}>
        <Field label="Title"><input className="ui-field" name="title" required pattern=".*\S.*" maxLength={80} /></Field>
        <Field label="Note"><textarea className="ui-field min-h-20 resize-none py-2" name="body" maxLength={500} /></Field>
        <Actions submit="Add note" onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function UploadForm({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore()
  const [problem, setProblem] = useState("")
  const [sending, setSending] = useState(false)
  if (state.projects.length === 0) return <NewProjectForm title="Create a project first" onClose={onClose} />
  return (
    <Modal title="Upload a file" onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={async (event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const file = data.get("file")
        if (!(file instanceof File) || !file.name) return
        if (file.size === 0) return setProblem("This file is empty.")
        if (file.size > MAX_FILE) return setProblem("This file is larger than 3 MB.")
        setProblem("")
        setSending(true)
        const saved = await dispatch({ type: "addDoc", file, projectId: Number(data.get("project")) })
        setSending(false)
        if (saved) onClose()
        else setProblem("The file was not saved. Please try again.")
      }}>
        <Field label="File"><input className="ui-field py-2" type="file" name="file" required /></Field>
        <Field label="Project">
          <select className="ui-field" name="project">{state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </Field>
        <p className="ui-sub">Up to 3 MB. Only this workspace can open it, and it is deleted with the workspace after a week.</p>
        {problem && <p role="alert" className="font-medium text-red-700">{problem}</p>}
        <Actions submit={sending ? "Uploading…" : "Upload"} busy={sending} onCancel={onClose} />
      </form>
    </Modal>
  )
}
