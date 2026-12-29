"use client"

import { useEffect, useState } from "react"
import type { Doc } from "@/lib/demo/types"
import { useStore } from "./store"

// Only these are shown, and never as a web page: an uploaded HTML or SVG file could run code here.
const IMAGES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" }
const TEXTS = ["txt", "md", "csv", "json", "log"]
const MAX_TEXT = 20_000

type Preview = { url: string; kind: "image" | "pdf" | "text" | "other"; text: string }

export function DocPreview({ doc }: { doc: Doc }) {
  const { contents } = useStore()
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let stale = false
    let url = ""
    const extension = doc.name.split(".").pop()?.toLowerCase() ?? ""
    const kind = extension in IMAGES ? "image" : extension === "pdf" ? "pdf" : TEXTS.includes(extension) ? "text" : "other"
    const load = async () => {
      const file = await contents(doc.id)
      const text = kind === "text" ? await file.text() : ""
      if (stale) return
      const type = kind === "image" ? IMAGES[extension] : kind === "pdf" ? "application/pdf" : "application/octet-stream"
      url = URL.createObjectURL(new Blob([file], { type }))
      setPreview({ url, kind, text })
    }
    load().catch((reason) => {
      console.error("Taskify: file could not be opened", reason)
      if (!stale) setError(reason instanceof Error ? reason.message : "Something went wrong.")
    })
    return () => {
      stale = true
      URL.revokeObjectURL(url)
    }
    // The store hands out the same function for the whole visit.
  }, [doc.id, doc.name, contents])

  if (error) return <p role="alert" className="font-medium text-red-700">The file didn&apos;t open. {error}</p>
  if (!preview) return <p className="text-gray-500">Opening the file…</p>
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing for Next to optimise */}
      {preview.kind === "image" && <img src={preview.url} alt={doc.name} className="max-h-[50vh] self-center rounded-lg border object-contain" />}
      {preview.kind === "pdf" && <iframe src={preview.url} title={doc.name} className="hidden h-[50vh] w-full rounded-lg border md:block" />}
      {preview.kind === "pdf" && <p className="text-gray-600 md:hidden">Phones can&apos;t show a PDF here. Download it to read it.</p>}
      {preview.kind === "text" && <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-lg border bg-gray-50 p-3 text-[13px]">{preview.text.slice(0, MAX_TEXT)}{preview.text.length > MAX_TEXT && "\n…"}</pre>}
      {preview.kind === "other" && <p className="text-gray-600">This type of file has no preview. Download it to open it.</p>}
      <a className="ui-btn" href={preview.url} download={doc.name}>Download</a>
    </>
  )
}
