"use client"

import { SESSION_KEY } from "@/lib/demo/api"

export default function ErrorPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-bold">Something broke.</h1>
      <p className="text-gray-600">Starting a fresh demo usually fixes it. Your changes will be gone.</p>
      <button type="button" className="ui-btn" onClick={() => {
        window.localStorage.removeItem(SESSION_KEY)
        window.location.assign("/tasks")
      }}>Start a fresh demo</button>
    </main>
  )
}
