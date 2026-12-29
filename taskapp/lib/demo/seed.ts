import { addDays, toISO } from "./dates.ts"
import type { State, Status } from "./types.ts"

export function createSeed(now: Date): State {
  const today = toISO(now)
  const at = (minutesAgo: number) => now.getTime() - minutesAgo * 60_000
  const task = (id: number, title: string, projectId: number, assigneeId: string, status: Status, due: number, description: string, doneDaysAgo?: number) => ({
    id, title, projectId, assigneeId, status, description,
    due: addDays(today, due),
    ...(doneDaysAgo === undefined ? {} : { completedAt: addDays(today, -doneDaysAgo) }),
  })

  return {
    version: 1,
    savedOn: today,
    nextId: 100,
    projects: [
      { id: 1, name: "Event Planning", dot: "#F472B6" },
      { id: 2, name: "Breakfast Plan", dot: "#4ADE80" },
      { id: 3, name: "Website Redesign", dot: "#60A5FA" },
    ],
    tasks: [
      task(10, "Design the landing page", 3, "zj", "in-progress", 0, "One clear goal per screen. Share a draft with the team before polishing."),
      task(11, "Fix icons on dark backgrounds", 3, "ar", "in-progress", -1, "Some icons disappear on dark backgrounds. Swap them for shapes that stay readable at 16px."),
      task(12, "Plan the launch week", 1, "lg", "pending", 1, "Pick the day, the announcement and who answers questions."),
      task(13, "Book the breakfast venue", 2, "os", "pending", 2, "Room for twelve, close to the office."),
      task(14, "Draft the welcome email", 3, "mb", "pending", 3, "Short, friendly, one link."),
      task(15, "Return the package", 1, "lg", "completed", 0, "", 0),
      task(16, "Update the user guide", 3, "ar", "completed", 0, "", 0),
    ],
    notes: [
      { id: 20, title: "Landing page for website", body: "Decide its one goal first.", done: false },
      { id: 21, title: "Icons on dark backgrounds", body: "Keep shapes readable when small.", done: false },
    ],
    chats: [
      {
        id: 30, name: "Development Team", unread: 0,
        messages: [
          { id: 31, from: "ar", text: "Icons on dark mode are almost there.", time: "09:02" },
          { id: 32, from: "zj", text: "Great, landing page next. Here is the draft.", time: "09:10", file: "landing-draft.fig · 2.1 MB" },
          { id: 33, from: "me", text: "Ship it on Friday?", time: "09:14" },
        ],
      },
      { id: 34, name: "Lily Grace", personId: "lg", unread: 2, messages: [
        { id: 35, from: "lg", text: "I called the venue.", time: "08:49" },
        { id: 36, from: "lg", text: "The venue is booked", time: "08:50" },
      ] },
      { id: 37, name: "Zoe Jane", personId: "zj", unread: 0, messages: [{ id: 38, from: "zj", text: "New mockups are up", time: "Mon" }] },
    ],
    docs: [
      { id: 40, name: "Q1 Report.pdf", ownerId: "ar", size: 2_048_000, projectId: 1, added: today },
      { id: 41, name: "Design Guidelines.fig", ownerId: "os", size: 5_120_000, projectId: 3, added: addDays(today, -1) },
      { id: 42, name: "API Documentation.md", ownerId: "mb", size: 512_000, projectId: 3, added: addDays(today, -8) },
    ],
    activity: [
      { id: 50, personId: "ar", text: "moved “Fix icons on dark backgrounds” to In Progress", at: at(10) },
      { id: 51, personId: "lg", text: "completed “Return the package”", at: at(60) },
      { id: 52, personId: "zj", text: "added a file to Website Redesign", at: at(1500) },
    ],
  }
}
