import { ago } from "@/lib/demo/dates"
import { personById } from "@/lib/demo/people"
import type { Activity } from "@/lib/demo/types"
import { Avatar } from "./ui"

export function ActivityList({ items }: { items: readonly Activity[] }) {
  if (items.length === 0) return <p className="ui-row text-gray-500">Nothing yet.</p>
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} className="ui-row">
          <Avatar id={item.personId} />
          <span className="min-w-0 flex-1 break-words">{personById(item.personId).name.split(" ")[0]} {item.text}</span>
          <span className="whitespace-nowrap text-[13px] text-gray-500">{ago(item.at, Date.now())}</span>
        </li>
      ))}
    </ul>
  )
}
