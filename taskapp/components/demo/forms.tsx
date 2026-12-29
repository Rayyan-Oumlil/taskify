"use client"

import type { FormEvent } from "react"
import { addDays } from "@/lib/demo/dates"
import { ME, TEAM } from "@/lib/demo/people"
import { Actions, Field, Modal } from "./modal"
import { useStore } from "./store"

const read = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  return (name: string) => String(data.get(name) ?? "")
}

export function NewTaskForm({ projectId, onClose }: { projectId?: number; onClose: () => void }) {
  const { state, dispatch, today } = useStore()
  return (
    <Modal title="New task" onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        const value = read(event)
        dispatch({ type: "addTask", title: value("title"), description: value("description"), assigneeId: value("assignee"), projectId: Number(value("project")), due: value("due") })
        onClose()
      }}>
        <Field label="Title"><input className="ui-field" name="title" required pattern=".*\S.*" maxLength={120} placeholder="What needs doing?" /></Field>
        <Field label="Description"><textarea className="ui-field min-h-20 resize-none py-2" name="description" maxLength={1000} placeholder="Add detail (optional)" /></Field>
        <div className="grid gap-2.5 md:grid-cols-3">
          <Field label="Assignee">
            <select className="ui-field" name="assignee" defaultValue={ME.id}>{[ME, ...TEAM].map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
          <Field label="Project">
            <select className="ui-field" name="project" defaultValue={projectId ?? state.projects[0]?.id}>{state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
          <Field label="Due"><input className="ui-field" type="date" name="due" required defaultValue={today} max={addDays(today, 730)} /></Field>
        </div>
        <Actions submit="Create task" onCancel={onClose} />
      </form>
    </Modal>
  )
}

export function NewProjectForm({ onClose }: { onClose: () => void }) {
  const { dispatch } = useStore()
  return (
    <Modal title="New project" onClose={onClose}>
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
  return (
    <Modal title="Upload a file" onClose={onClose}>
      <form className="flex flex-col gap-3.5" onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const file = data.get("file")
        if (!(file instanceof File) || !file.name) return
        dispatch({ type: "addDoc", name: file.name, size: file.size, projectId: Number(data.get("project")) })
        onClose()
      }}>
        <Field label="File"><input className="ui-field py-2" type="file" name="file" required /></Field>
        <Field label="Project">
          <select className="ui-field" name="project">{state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </Field>
        <p className="ui-sub">Your file stays on your computer. The demo only keeps its name and size.</p>
        <Actions submit="Add file" onCancel={onClose} />
      </form>
    </Modal>
  )
}
