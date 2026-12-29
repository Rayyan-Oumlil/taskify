"use client"

import { STORAGE_KEY } from "@/lib/demo/storage"

export default function ErrorPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-bold">Something broke.</h1>
      <p className="text-gray-600">Restoring the sample data usually fixes it. Your changes in this browser will be lost.</p>
      <button type="button" className="ui-btn" onClick={() => {
        window.localStorage.removeItem(STORAGE_KEY)
        window.location.assign("/tasks")
      }}>Restore sample data</button>
    </main>
  )
}
