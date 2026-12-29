"use client"

import { CircleCheck, FileText, FolderKanban, MessageSquare, Users } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

const PAGES = [
  ["/tasks", "Tasks", CircleCheck],
  ["/projects", "Projects", FolderKanban],
  ["/people", "People", Users],
  ["/chats", "Chats", MessageSquare],
  ["/documents", "Documents", FileText],
] as const

/** Header, navigation and page area. It needs no data, so it can show while the demo loads. */
export function Frame({ tools, sidebar, unread = 0, children }: { tools?: ReactNode; sidebar: ReactNode; unread?: number; children: ReactNode }) {
  const path = usePathname()
  const badge = (href: string) => href === "/chats" && unread > 0 && (
    <span className="rounded-full bg-blue-600 px-1.5 text-[11px] font-bold leading-[18px] text-white">{unread}<span className="sr-only"> unread</span></span>
  )
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-sm">
      <header className="flex min-h-14 flex-wrap items-center gap-x-2 gap-y-3 border-b bg-white px-4 py-2.5 md:min-h-16 md:flex-nowrap md:gap-x-3 md:px-6">
        <Link href="/" className="text-xl font-bold md:text-[22px]">Taskify</Link>
        <nav aria-label="Main" className="ml-2 hidden gap-1 md:flex lg:gap-2">
          {PAGES.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`flex min-h-9 items-center gap-2 rounded-lg px-3 font-medium lg:px-4 ${path === href ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:bg-gray-100"}`}>
              <Icon className="hidden h-4 w-4 lg:block" aria-hidden />{label}{badge(href)}
            </Link>
          ))}
        </nav>
        {tools}
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-[232px] flex-none flex-col gap-3 border-r bg-white p-4 md:flex">{sidebar}</aside>
        <main className="flex min-w-0 flex-1 flex-col gap-4 [overflow-wrap:anywhere] p-4 pb-24 md:gap-5 md:p-6">{children}</main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t bg-white px-1 pb-2.5 pt-1.5 md:hidden">
        {PAGES.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${path === href ? "bg-blue-100 text-blue-700" : "text-gray-600"}`}>
            <Icon className="h-4 w-4" aria-hidden />{label}
            <span className="absolute left-1/2 top-0 ml-1">{badge(href)}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}

const Block = ({ className }: { className: string }) => <div className={`animate-pulse rounded-xl bg-gray-200/70 ${className}`} />

/** The page before its data arrives. */
export function Skeleton() {
  return (
    <Frame sidebar={<><Block className="h-5 w-20" /><Block className="h-8" /><Block className="h-8" /><Block className="h-8" /></>}>
      <p role="status" className="sr-only">Loading the demo…</p>
      <Block className="h-12 w-52" />
      <div className="grid grid-cols-4 gap-1.5 md:gap-3">{[0, 1, 2, 3].map((n) => <Block key={n} className="h-[58px]" />)}</div>
      <Block className="h-[420px]" />
    </Frame>
  )
}
