"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { useStore } from "@/components/demo/store"
import { Avatar, FilterNote, PageTitle, Segmented } from "@/components/demo/ui"
import { TEAM } from "@/lib/demo/people"
import { sorted } from "@/lib/demo/selectors"

const TEAMS = [["all", "All Teams"], ...[...new Set(TEAM.map((p) => p.team))].map((t) => [t, t] as const)] as const

export default function PeoplePage() {
  const { state } = useStore()
  const router = useRouter()
  const wanted = useSearchParams().get("person")
  const [team, setTeam] = useState<string>("all")
  const only = TEAM.find((p) => p.id === wanted)
  const people = only ? [only] : TEAM.filter((p) => team === "all" || p.team === team)

  return (
    <>
      <PageTitle title="People" sub="Who is around, and what they are working on" />
      {only
        ? <FilterNote text={`Showing ${only.name}`} onClear={() => router.push("/people")} />
        : <Segmented label="Team" value={team} options={TEAMS} onChange={setTeam} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
        {people.map((person) => {
          const open = sorted(state.tasks.filter((t) => t.assigneeId === person.id && t.status !== "completed"))
          const task = open.find((t) => t.status === "in-progress") ?? open[0]
          return (
            <article key={person.id} className="ui-card flex flex-col gap-3 p-[18px]">
              <div className="flex items-center gap-3">
                <Avatar id={person.id} />
                <div className="min-w-0 flex-1"><h2 className="text-[15px] font-medium">{person.name}</h2><span className="ui-sub">{person.team}</span></div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${person.online ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>{person.online ? "Online" : "Away"}</span>
              </div>
              <p>
                <span className="ui-sub">Working on</span>
                {task ? <Link href={`/tasks?task=${task.id}`} className="break-words font-medium hover:text-blue-700">{task.title}</Link> : <span className="font-medium">Nothing assigned</span>}
                {open.length > 1 && <span className="text-gray-500"> and {open.length - 1} more</span>}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-gray-500">{person.hours}</span>
                <button type="button" className="ui-ghost" onClick={() => router.push(`/chats?person=${person.id}`)}>Message</button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
