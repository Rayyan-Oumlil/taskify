import type { Person } from "./types.ts"

const p = (id: string, name: string, initials: string, team: string, hours: string, online: boolean, bg: string, fg: string): Person =>
  ({ id, name, initials, team, hours, online, bg, fg })

export const ME: Person = p("me", "You", "YOU", "Product", "09:00 – 17:00 UTC", true, "#111827", "#ffffff")

export const TEAM: readonly Person[] = [
  p("lg", "Lily Grace", "LG", "Design", "09:00 – 17:00 UTC", true, "#FCE7F3", "#9D174D"),
  p("ar", "Adam Reid", "AR", "Development", "08:00 – 16:00 UTC", true, "#DBEAFE", "#1E40AF"),
  p("os", "Owen Scott", "OS", "Quality", "10:00 – 18:00 UTC", false, "#DCFCE7", "#166534"),
  p("mb", "Mia Belle", "MB", "Design", "09:30 – 17:30 UTC", true, "#FEF3C7", "#92400E"),
  p("zj", "Zoe Jane", "ZJ", "Product", "09:00 – 17:00 UTC", false, "#EDE9FE", "#5B21B6"),
]

export const personById = (id: string): Person => (id === ME.id ? ME : TEAM.find((x) => x.id === id) ?? ME)
