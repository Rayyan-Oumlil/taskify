"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { useStore } from "@/components/demo/store"
import { Avatar, FilterNote, PageTitle, Segmented } from "@/components/demo/ui"
import { TEAM } from "@/lib/demo/people"

const TEAMS = [["all", "All Teams"], ...[...new Set(TEAM.map((p) => p.team))].map((t) => [t, t] as const)] as const

export default function PeoplePage() {
  const { state, dispatch } = useStore()
  const router = useRouter()
  const wanted = useSearchParams().get("person")
  const [team, setTeam] = useState<string>("all")
  const only = TEAM.find((p) => p.id === wanted)
  const people = only ? [only] : TEAM.filter((p) => team === "all" || p.team === team)

  return (
    <>
      <PageTitle title="People" sub="Manage your team members and view their availability" />
      {only
        ? <FilterNote text={`Showing ${only.name}`} onClear={() => router.push("/people")} />
        : <Segmented label="Team" value={team} options={TEAMS} onChange={setTeam} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
        {people.map((person) => {
          const task = state.tasks.find((t) => t.assigneeId === person.id && t.status !== "completed")
          return (
            <article key={person.id} className="ui-card flex flex-col gap-3 p-[18px]">
              <div className="flex items-center gap-3">
                <Avatar id={person.id} />
                <div className="min-w-0 flex-1"><h2 className="text-[15px] font-medium">{person.name}</h2><span className="ui-sub">{person.team}</span></div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${person.online ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>{person.online ? "Online" : "Away"}</span>
              </div>
              <p><span className="ui-sub">Working on</span><span className="break-words font-medium">{task?.title ?? "Nothing assigned"}</span></p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-gray-500">{person.hours}</span>
                <button type="button" className="ui-ghost" onClick={() => {
                  dispatch({ type: "openChat", personId: person.id })
                  router.push("/chats")
                }}>Message</button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
