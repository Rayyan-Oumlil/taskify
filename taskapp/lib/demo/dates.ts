const pad = (n: number) => String(n).padStart(2, "0")

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Noon avoids daylight-saving edges when adding days. */
export const fromISO = (iso: string) => new Date(`${iso}T12:00:00`)

export function addDays(iso: string, days: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

export const diffDays = (from: string, to: string) =>
  Math.round((fromISO(to).getTime() - fromISO(from).getTime()) / 86_400_000)

export const mondayOf = (iso: string) => addDays(iso, -((fromISO(iso).getDay() + 6) % 7))

export const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  fromISO(iso).toLocaleDateString("en-US", options)

export function dueLabel(due: string, today: string): string {
  const days = diffDays(today, due)
  if (days === 0) return "Today"
  if (days === -1) return "Yesterday"
  if (days === 1) return "Tomorrow"
  if (days > 1 && days < 7) return format(due, { weekday: "short" })
  return format(due, { month: "short", day: "numeric" })
}

export function ago(at: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`
  const days = Math.round(minutes / 1440)
  return days === 1 ? "Yesterday" : `${days} days ago`
}
