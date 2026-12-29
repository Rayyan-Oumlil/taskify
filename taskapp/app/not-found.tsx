import Link from "next/link"

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 p-8 pt-24">
      <h1 className="text-2xl font-bold">This page doesn&apos;t exist.</h1>
      <p className="text-gray-600">The link may be old or mistyped.</p>
      <Link href="/tasks" className="ui-btn">Go to the demo</Link>
    </main>
  )
}
