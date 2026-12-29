"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Modal } from "@/components/demo/modal"
import { useStore } from "@/components/demo/store"
import { Avatar, PageTitle } from "@/components/demo/ui"
import { isSaving } from "@/lib/demo/api"
import { TEAM } from "@/lib/demo/people"
import type { Chat } from "@/lib/demo/types"

function ChatIcon({ chat }: { chat: Chat }) {
  if (chat.personId) return <Avatar id={chat.personId} />
  return <span aria-hidden className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-blue-600 text-[11px] font-semibold text-white">{chat.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
}

export default function ChatsPage() {
  const { state, dispatch } = useStore()
  const [picking, setPicking] = useState(false)
  const [text, setText] = useState("")
  const thread = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const params = useSearchParams()
  const person = TEAM.find((p) => p.id === params.get("person"))
  const existing = person && state.chats.find((c) => c.personId === person.id)
  // Without a choice in the address, the most recent conversation is shown.
  const chat = person ? existing : state.chats.find((c) => c.id === Number(params.get("chat"))) ?? state.chats[0]
  const saving = !chat || isSaving(chat)

  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight })
  }, [chat?.id, chat?.messages.length])

  // A link from the People page may ask for a conversation that doesn't exist yet. Asked once per
  // person, so a server that refuses isn't asked forever.
  const asked = useRef<string | null>(null)
  const missing = person && !existing ? person.id : null
  useEffect(() => {
    if (!missing || asked.current === missing) return
    asked.current = missing
    dispatch({ type: "openChat", personId: missing })
  })

  const read = useRef<number | null>(null)
  useEffect(() => {
    if (!chat || chat.unread === 0 || read.current === chat.id) return
    read.current = chat.id
    dispatch({ type: "readChat", id: chat.id })
  })

  const open = (to: Chat) => {
    setText("")
    router.replace(to.personId ? `/chats?person=${to.personId}` : `/chats?chat=${to.id}`, { scroll: false })
  }

  return (
    <>
      <PageTitle title="Chats" sub="Teammates here are sample people, so they won't reply."
        action={<button type="button" className="ui-btn" onClick={() => setPicking(true)}>+ New Chat</button>} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <ul className="ui-card relative flex min-w-0 overflow-x-auto lg:block lg:overflow-hidden" aria-label="Conversations">
          {state.chats.map((c) => (
            <li key={c.id} className="flex-none lg:border-b lg:border-gray-100 lg:last:border-0">
              <button type="button" aria-current={c.id === chat?.id} onClick={() => open(c)}
                className={`flex w-full items-center gap-3 px-3.5 py-3 text-left ${c.id === chat?.id ? "bg-blue-50" : "hover:bg-gray-50"}`}>
                <ChatIcon chat={c} />
                <span className="min-w-0 flex-1">
                  <span className="block whitespace-nowrap text-[15px] font-medium">{c.name}</span>
                  <span className="ui-sub hidden truncate lg:block">{c.messages.at(-1)?.text ?? "No messages yet"}</span>
                </span>
                {c.unread > 0 && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">{c.unread}<span className="sr-only"> unread</span></span>}
              </button>
            </li>
          ))}
        </ul>

        {chat && (
          <section className="ui-card flex h-[50vh] min-h-[320px] md:h-[60vh] flex-col gap-2.5 p-4" aria-label={chat.name}>
            <h2 className="font-semibold">{chat.name}</h2>
            <div ref={thread} className="flex flex-1 flex-col overflow-y-auto" aria-live="polite">
              {chat.messages.length === 0 && <p className="m-auto text-gray-500">No messages yet. Say hello.</p>}
              <ol className="mt-auto flex flex-col gap-2.5">
                {chat.messages.map((m) => (
                  <li key={m.id} className={`flex max-w-[80%] items-end gap-2 ${m.from === "me" ? "self-end" : "self-start"}`}>
                    {m.from !== "me" && <Avatar id={m.from} />}
                    <div className={`min-w-0 rounded-xl px-3.5 py-2.5 ${m.from === "me" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      {m.file && <p className="text-[13px] font-medium text-blue-700">{m.file}</p>}
                      <span className={`text-[12px] ${m.from === "me" ? "text-blue-100" : "text-gray-500"}`}>{m.time}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <form className="flex gap-2" onSubmit={async (event) => {
              event.preventDefault()
              const typed = text
              setText("")
              if (!(await dispatch({ type: "sendMessage", chatId: chat.id, text: typed }))) setText((now) => now || typed)
            }}>
              <input className="ui-field" aria-label="Message" placeholder="Write a message…" maxLength={1000} required pattern=".*\S.*" title="Write something first" disabled={saving} value={text} onChange={(event) => setText(event.target.value)} />
              <button type="submit" className="ui-btn" disabled={saving}>Send</button>
            </form>
          </section>
        )}
      </div>

      {picking && (
        <Modal title="New chat" onClose={() => setPicking(false)}>
          <ul>
            {TEAM.map((person) => (
              <li key={person.id}>
                <button type="button" className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left hover:bg-gray-50" onClick={() => {
                  setText("")
                  router.replace(`/chats?person=${person.id}`, { scroll: false })
                  setPicking(false)
                }}>
                  <Avatar id={person.id} />{person.name}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  )
}
