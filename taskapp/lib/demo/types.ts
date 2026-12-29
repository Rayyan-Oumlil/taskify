export type Status = "pending" | "in-progress" | "completed"
export type Priority = "low" | "medium" | "high"

export interface Person {
  id: string
  name: string
  initials: string
  team: string
  hours: string
  online: boolean
  bg: string
  fg: string
}
export interface Project { id: number; name: string; dot: string }
export interface Step { text: string; done: boolean }
export interface Comment { author: string; text: string; at: string }
export interface Task {
  id: number
  title: string
  description: string
  status: Status
  priority: Priority
  assigneeId: string
  projectId: number
  /** yyyy-mm-dd */
  due: string
  completedAt?: string
  checklist: Step[]
  comments: Comment[]
}
export interface Note { id: number; title: string; body: string; done: boolean }
export interface Message { id: number; from: string; text: string; time: string; file?: string }
export interface Chat { id: number; name: string; personId?: string; unread: number; messages: Message[] }
export interface Doc { id: number; name: string; ownerId: string; size: number; projectId: number; added: string; /** The server has the file itself, not only its name. */ stored: boolean }
export interface Activity { id: number; personId: string; text: string; at: number }

export interface State {
  projects: Project[]
  tasks: Task[]
  notes: Note[]
  chats: Chat[]
  docs: Doc[]
  activity: Activity[]
}
