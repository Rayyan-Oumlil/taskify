"use client"

import { FileText } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { DocPreview } from "@/components/demo/doc-preview"
import { UploadForm } from "@/components/demo/forms"
import { Modal } from "@/components/demo/modal"
import { useStore } from "@/components/demo/store"
import { PageTitle, Segmented } from "@/components/demo/ui"
import { dueLabel } from "@/lib/demo/dates"
import { personById } from "@/lib/demo/people"

const size = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_048_576).toFixed(2)} MB` : `${Math.ceil(bytes / 1024)} KB`)

export default function DocumentsPage() {
  const { state, dispatch, today } = useStore()
  const router = useRouter()
  const [filter, setFilter] = useState("all")
  const [uploading, setUploading] = useState(false)
  const wanted = Number(useSearchParams().get("doc"))
  const opened = state.docs.find((d) => d.id === wanted)
  const projectName = (id: number) => state.projects.find((p) => p.id === id)?.name ?? ""
  const open = (id: number) => router.push(`/documents?doc=${id}`, { scroll: false })
  const close = () => router.replace("/documents", { scroll: false })

  const filters = [["all", "All files"], ...state.projects.filter((p) => state.docs.some((d) => d.projectId === p.id)).map((p) => [String(p.id), p.name] as const)] as const
  const active = filters.some(([key]) => key === filter) ? filter : "all"
  const docs = state.docs.filter((d) => active === "all" || String(d.projectId) === active)
  const added = (iso: string) => dueLabel(iso, today).replace("Today", "today").replace("Yesterday", "yesterday")

  return (
    <>
      <PageTitle title="Documents" sub="The files of every project, in one list"
        action={<button type="button" className="ui-btn" onClick={() => setUploading(true)}>+ Upload</button>} />

      <div className="hidden gap-4 md:grid md:grid-cols-3">
        {state.docs.slice(0, 3).map((doc) => (
          <button key={doc.id} type="button" className="ui-card flex items-center gap-3 p-4 text-left hover:shadow-md" onClick={() => open(doc.id)}>
            <FileText className="h-4 w-4 flex-none text-blue-600" aria-hidden />
            <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{doc.name}</span><span className="ui-sub">Added {added(doc.added)}</span></span>
          </button>
        ))}
      </div>

      <section className="ui-card">
        <div className="flex px-3.5 py-4 md:px-5"><Segmented label="Project" value={active} options={filters} onChange={setFilter} /></div>
        <ul>
          {docs.map((doc) => (
            <li key={doc.id} className="ui-row">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-blue-100 text-blue-600"><FileText className="h-4 w-4" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{doc.name}</span>
                <span className="ui-sub">{personById(doc.ownerId).name} · {size(doc.size)} · {added(doc.added)}</span>
              </span>
              <span className="hidden text-[13px] text-gray-500 lg:block">{projectName(doc.projectId)}</span>
              <button type="button" className="ui-ghost" aria-label={`Open ${doc.name}`} onClick={() => open(doc.id)}>Open</button>
            </li>
          ))}
        </ul>
        {docs.length === 0 && <p className="ui-row text-gray-500">No files yet.</p>}
      </section>

      {uploading && <UploadForm onClose={() => setUploading(false)} />}
      {opened && (
        <Modal title={opened.name} onClose={close}>
          <p className="break-words">{personById(opened.ownerId).name} · {size(opened.size)} · added {added(opened.added)} · {projectName(opened.projectId)}</p>
          {opened.stored ? <DocPreview key={opened.id} doc={opened} /> : <p className="ui-sub">Only the name of this older file was kept, so there is nothing to open.</p>}
          <button type="button" className="ui-ghost self-start text-red-700" onClick={() => {
            dispatch({ type: "deleteDoc", id: opened.id })
            close()
          }}>Delete file</button>
        </Modal>
      )}
    </>
  )
}
