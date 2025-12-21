"use client"

import { useState, useEffect } from "react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

console.log("[v0] API Base URL:", API_BASE_URL)

// Types from backend
interface BackendTask {
  id: number
  title: string
  status: string
  user_id: number
}

interface BackendProject {
  id: number
  name: string
  color?: string
}

interface BackendUser {
  id: number
  username?: string
  name?: string
  email: string
  image_url?: string
  working_hours_start?: string
  working_hours_end?: string
  working_hours_timezone?: string
  team?: string
}

interface UserWithWorkingHours {
  id: string
  name: string
  email: string
  imageURL?: string
  workingHours?: {
    start: string
    end: string
    timezone: string
  }
  team?: string
}

interface BackendChat {
  id: number
  name: string
  type: "individual" | "group"
  participants?: number[]
}

interface BackendDocument {
  id: number
  name: string
  type: string
  size: number
  owner_id: number
}

// Frontend types
interface Task {
  id: number
  name: string
  comments: number
  likes: number
  assigneeId: string
  status: string
  statusColor: string
}

interface Project {
  id: string
  name: string
  color: string
}

interface User {
  id: string
  name: string
  email: string
  imageURL?: string
  workingHours?: {
    start: string
    end: string
    timezone: string
  }
  team?: string
}

// Utility to convert backend status to frontend format
const getStatusColor = (status: string) => {
  const statusMap: Record<string, { text: string; color: string }> = {
    pending: {
      text: "Pending",
      color: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300",
    },
    "in-progress": {
      text: "In Progress",
      color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    },
    completed: {
      text: "Completed",
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    },
  }
  return statusMap[status.toLowerCase()] || statusMap.pending
}

// Mock data for fallback
const MOCK_TASKS: BackendTask[] = [
  { id: 1, title: "Help DStudio get more customers", status: "in-progress", user_id: 0 },
  { id: 2, title: "Plan a trip", status: "pending", user_id: 1 },
  { id: 3, title: "Return a package", status: "completed", user_id: 2 },
  { id: 4, title: "Design new landing page", status: "completed", user_id: 3 },
  { id: 5, title: "Update user documentation", status: "completed", user_id: 4 },
]

const MOCK_PROJECTS: BackendProject[] = [
  { id: 1, name: "Event Planning", color: "bg-pink-200 dark:bg-pink-800" },
  { id: 2, name: "Breakfast Plan", color: "bg-green-200 dark:bg-green-800" },
  { id: 3, name: "Website Redesign", color: "bg-blue-200 dark:bg-blue-800" },
]

const MOCK_USERS: BackendUser[] = [
  { id: 1, name: "Lily Grace", email: "lily@example.com" },
  { id: 2, name: "Owen Scott", email: "owen@example.com" },
  { id: 3, name: "Zoe Walker", email: "zoe@example.com" },
]

const MOCK_CHATS: BackendChat[] = [
  { id: 1, name: "Lily Grace", type: "individual", participants: [1] },
  { id: 2, name: "Development Team", type: "group", participants: [1, 2, 3] },
]

const MOCK_DOCUMENTS: BackendDocument[] = [
  { id: 1, name: "Q1 Report.pdf", type: "pdf", size: 2048000, owner_id: 1 },
  { id: 2, name: "Design Guidelines.figma", type: "figma", size: 5120000, owner_id: 2 },
  { id: 3, name: "API Documentation.md", type: "markdown", size: 512000, owner_id: 3 },
]

async function fetchFromAPI<T>(endpoint: string, mockData: T): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  console.log(`[v0] Attempting to fetch from: ${url}`)

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(url, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

        const data = await response.json()
        console.log(`[v0] Successfully fetched from ${endpoint}:`, data)
        // Handle empty responses
        if (data === null || data === undefined) {
          return mockData
        }
        return data
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.warn(
      `[v0] Failed to fetch from ${endpoint} (${errorMsg}). Using mock data. Make sure your backend is running at ${API_BASE_URL}`,
    )
    return mockData
  }
}

async function postToAPI<T>(endpoint: string, body: any): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  console.log(`[v0] POST to: ${url}`, body)

  try {
    const response = await fetch(url, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    console.log(`[v0] Successfully posted to ${endpoint}:`, data)
    return data
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error(`[v0] Failed to POST to ${endpoint}:`, errorMsg)
    throw error
  }
}

async function putToAPI<T>(endpoint: string, body: any): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  console.log(`[v0] PUT to: ${url}`, body)

  try {
    const response = await fetch(url, {
      method: "PUT",
      mode: "cors",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    console.log(`[v0] Successfully PUT to ${endpoint}:`, data)
    return data
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error(`[v0] Failed to PUT to ${endpoint}:`, errorMsg)
    throw error
  }
}

async function deleteFromAPI(endpoint: string): Promise<void> {
  const url = `${API_BASE_URL}${endpoint}`
  console.log(`[v0] DELETE from: ${url}`)

  try {
    const response = await fetch(url, {
      method: "DELETE",
      mode: "cors",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    console.log(`[v0] Successfully deleted from ${endpoint}`)
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error(`[v0] Failed to DELETE from ${endpoint}:`, errorMsg)
    throw error
  }
}

export function useTasks() {
  const [tasks, setTasks] = useState<Record<string, Task[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true)
        const backendTasks: BackendTask[] = await fetchFromAPI<BackendTask[]>("/tasks", MOCK_TASKS)
        
        // Ensure it's an array
        const tasksArray = Array.isArray(backendTasks) ? backendTasks : []

        // Convert backend tasks to frontend format and group by status/time period
        const groupedTasks: Record<string, Task[]> = {
          "This Week": [],
          "Last Week": [],
          "This Month": [],
        }

        tasksArray.forEach((task, index) => {
          const statusInfo = getStatusColor(task.status)
          const frontendTask: Task = {
            id: task.id,
            name: task.title,
            comments: 0,
            likes: 0,
            assigneeId: `people_${task.user_id}`,
            status: statusInfo.text,
            statusColor: statusInfo.color,
          }

          // Simple grouping - in production, use actual dates
          if (index < Math.ceil(tasksArray.length / 3)) {
            groupedTasks["This Week"].push(frontendTask)
          } else if (index < Math.ceil((tasksArray.length * 2) / 3)) {
            groupedTasks["Last Week"].push(frontendTask)
          } else {
            groupedTasks["This Month"].push(frontendTask)
          }
        })

        setTasks(groupedTasks)
        setError(null)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch tasks"
        console.error("[v0] Task fetch error:", errorMessage)
        setError(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    fetchTasks()
  }, [])

  const createTask = async (task: { name: string; assigneeId: string; status?: string }) => {
    try {
      // Extract user ID from assigneeId (e.g., "people_1" -> 1)
      const userId = parseInt(task.assigneeId.replace("people_", "")) || 1
      
      const backendTask = await postToAPI<BackendTask>("/tasks", {
        title: task.name,
        description: "",
        user_id: userId,
      })
      
      // Refresh tasks
      const backendTasks: BackendTask[] = await fetchFromAPI<BackendTask[]>("/tasks", MOCK_TASKS)
      const tasksArray = Array.isArray(backendTasks) ? backendTasks : []
      
      const groupedTasks: Record<string, Task[]> = {
        "This Week": [],
        "Last Week": [],
        "This Month": [],
      }

      tasksArray.forEach((t, index) => {
        const statusInfo = getStatusColor(t.status)
        const frontendTask: Task = {
          id: t.id,
          name: t.title,
          comments: 0,
          likes: 0,
          assigneeId: `people_${t.user_id}`,
          status: statusInfo.text,
          statusColor: statusInfo.color,
        }

        if (index < Math.ceil(tasksArray.length / 3)) {
          groupedTasks["This Week"].push(frontendTask)
        } else if (index < Math.ceil((tasksArray.length * 2) / 3)) {
          groupedTasks["Last Week"].push(frontendTask)
        } else {
          groupedTasks["This Month"].push(frontendTask)
        }
      })

      setTasks(groupedTasks)
      return backendTask
    } catch (error) {
      console.error("[v0] Failed to create task:", error)
      throw error
    }
  }

  const updateTask = async (taskId: number, updates: { name?: string; status?: string; assigneeId?: string }) => {
    try {
      const updateData: any = {}
      if (updates.name) updateData.title = updates.name
      if (updates.status) {
        // Convert frontend status to backend status
        const statusMap: Record<string, string> = {
          "In Progress": "in_progress",
          "Completed": "completed",
          "Pending": "pending",
        }
        updateData.status = statusMap[updates.status] || updates.status.toLowerCase()
      }

      await putToAPI(`/tasks/${taskId}`, updateData)
      
      // Refresh tasks
      const backendTasks: BackendTask[] = await fetchFromAPI<BackendTask[]>("/tasks", MOCK_TASKS)
      const tasksArray = Array.isArray(backendTasks) ? backendTasks : []
      
      const groupedTasks: Record<string, Task[]> = {
        "This Week": [],
        "Last Week": [],
        "This Month": [],
      }

      tasksArray.forEach((t, index) => {
        const statusInfo = getStatusColor(t.status)
        const frontendTask: Task = {
          id: t.id,
          name: t.title,
          comments: 0,
          likes: 0,
          assigneeId: `people_${t.user_id}`,
          status: statusInfo.text,
          statusColor: statusInfo.color,
        }

        if (index < Math.ceil(tasksArray.length / 3)) {
          groupedTasks["This Week"].push(frontendTask)
        } else if (index < Math.ceil((tasksArray.length * 2) / 3)) {
          groupedTasks["Last Week"].push(frontendTask)
        } else {
          groupedTasks["This Month"].push(frontendTask)
        }
      })

      setTasks(groupedTasks)
    } catch (error) {
      console.error("[v0] Failed to update task:", error)
      throw error
    }
  }

  const deleteTask = async (taskId: number) => {
    try {
      await deleteFromAPI(`/tasks/${taskId}`)
      
      // Refresh tasks
      const backendTasks: BackendTask[] = await fetchFromAPI<BackendTask[]>("/tasks", MOCK_TASKS)
      const tasksArray = Array.isArray(backendTasks) ? backendTasks : []
      
      const groupedTasks: Record<string, Task[]> = {
        "This Week": [],
        "Last Week": [],
        "This Month": [],
      }

      tasksArray.forEach((t, index) => {
        const statusInfo = getStatusColor(t.status)
        const frontendTask: Task = {
          id: t.id,
          name: t.title,
          comments: 0,
          likes: 0,
          assigneeId: `people_${t.user_id}`,
          status: statusInfo.text,
          statusColor: statusInfo.color,
        }

        if (index < Math.ceil(tasksArray.length / 3)) {
          groupedTasks["This Week"].push(frontendTask)
        } else if (index < Math.ceil((tasksArray.length * 2) / 3)) {
          groupedTasks["Last Week"].push(frontendTask)
        } else {
          groupedTasks["This Month"].push(frontendTask)
        }
      })

      setTasks(groupedTasks)
    } catch (error) {
      console.error("[v0] Failed to delete task:", error)
      throw error
    }
  }

  return { tasks, loading, error, createTask, updateTask, deleteTask }
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true)
        const backendProjects: BackendProject[] = await fetchFromAPI<BackendProject[]>("/projects", MOCK_PROJECTS)
        
        // Ensure it's an array
        const projectsArray = Array.isArray(backendProjects) ? backendProjects : []

        // Convert backend projects to frontend format
        const frontendProjects: Project[] = projectsArray.map((project) => ({
          id: project.id.toString(),
          name: project.name,
          color: project.color || "bg-blue-200 dark:bg-blue-800",
        }))

        setProjects(frontendProjects)
        setError(null)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch projects"
        console.error("[v0] Project fetch error:", errorMessage)
        setError(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
  }, [])

  const addProject = async (project: Omit<Project, "id">) => {
    try {
      // Default user ID to 1 if not provided
      const backendProject = await postToAPI<BackendProject>("/projects", {
        name: project.name,
        color: project.color,
        user_id: 1, // Default user ID
      })
      
      // Refresh projects
      const backendProjects: BackendProject[] = await fetchFromAPI<BackendProject[]>("/projects", MOCK_PROJECTS)
      const projectsArray = Array.isArray(backendProjects) ? backendProjects : []

      const frontendProjects: Project[] = projectsArray.map((p) => ({
        id: p.id.toString(),
        name: p.name,
        color: p.color || "bg-blue-200 dark:bg-blue-800",
      }))

      setProjects(frontendProjects)
      return backendProject
    } catch (error) {
      console.error("[v0] Failed to create project:", error)
      // Fallback to local state if API fails
      const newProject = {
        ...project,
        id: Date.now().toString(),
      }
      setProjects([...projects, newProject])
      throw error
    }
  }

  const updateProject = async (projectId: string, updates: Partial<Project>) => {
    try {
      await putToAPI(`/projects/${projectId}`, {
        name: updates.name,
        color: updates.color,
      })
      
      // Refresh projects
      const backendProjects: BackendProject[] = await fetchFromAPI<BackendProject[]>("/projects", MOCK_PROJECTS)
      const projectsArray = Array.isArray(backendProjects) ? backendProjects : []

      const frontendProjects: Project[] = projectsArray.map((p) => ({
        id: p.id.toString(),
        name: p.name,
        color: p.color || "bg-blue-200 dark:bg-blue-800",
      }))

      setProjects(frontendProjects)
    } catch (error) {
      console.error("[v0] Failed to update project:", error)
      throw error
    }
  }

  const deleteProject = async (projectId: string) => {
    try {
      await deleteFromAPI(`/projects/${projectId}`)
      
      // Refresh projects
      const backendProjects: BackendProject[] = await fetchFromAPI<BackendProject[]>("/projects", MOCK_PROJECTS)
      const projectsArray = Array.isArray(backendProjects) ? backendProjects : []

      const frontendProjects: Project[] = projectsArray.map((p) => ({
        id: p.id.toString(),
        name: p.name,
        color: p.color || "bg-blue-200 dark:bg-blue-800",
      }))

      setProjects(frontendProjects)
    } catch (error) {
      console.error("[v0] Failed to delete project:", error)
      throw error
    }
  }

  return { projects, loading, error, addProject, updateProject, deleteProject }
}

export function useUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true)
        const backendUsers: BackendUser[] = await fetchFromAPI<BackendUser[]>("/users", MOCK_USERS)

        // Ensure it's an array
        const usersArray = Array.isArray(backendUsers) ? backendUsers : []

        // Convert backend users to frontend format
        const frontendUsers: User[] = usersArray.map((user) => ({
          id: `people_${user.id}`,
          name: user.name || user.username || `User ${user.id}`,
          email: user.email,
          imageURL: user.image_url,
          workingHours: user.working_hours_start && user.working_hours_end ? {
            start: user.working_hours_start,
            end: user.working_hours_end,
            timezone: user.working_hours_timezone || "UTC",
          } : undefined,
          team: user.team,
        }))

        setUsers(frontendUsers)
        setError(null)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to fetch users"
        console.error("[v0] User fetch error:", errorMessage)
        setError(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  return { users, loading, error }
}

export function useChats() {
  const [chats, setChats] = useState<BackendChat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchChats = async () => {
    try {
      setLoading(true)
      const backendChats: BackendChat[] = await fetchFromAPI<BackendChat[]>("/chats", MOCK_CHATS)
      setChats(backendChats)
      setError(null)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch chats"
      console.error("[v0] Chat fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchChats()
  }, [])

  const createChat = async (chat: { name: string; type: "individual" | "group"; createdBy?: number }) => {
    try {
      const backendChat = await postToAPI<BackendChat>("/chats", {
        name: chat.name,
        type: chat.type === "individual" ? "direct" : "group",
        created_by: chat.createdBy || 1,
      })
      await fetchChats() // Refresh chats
      return backendChat
    } catch (error) {
      console.error("[v0] Failed to create chat:", error)
      throw error
    }
  }

  const deleteChat = async (chatId: number) => {
    try {
      await deleteFromAPI(`/chats/${chatId}`)
      await fetchChats() // Refresh chats
    } catch (error) {
      console.error("[v0] Failed to delete chat:", error)
      throw error
    }
  }

  const createMessage = async (chatId: number, content: string, userId: number = 1) => {
    try {
      const message = await postToAPI(`/chats/${chatId}/messages`, {
        chat_id: chatId,
        user_id: userId,
        content: content,
      })
      return message
    } catch (error) {
      console.error("[v0] Failed to create message:", error)
      throw error
    }
  }

  const getMessages = async (chatId: number) => {
    try {
      const messages = await fetchFromAPI(`/chats/${chatId}/messages`, [])
      return messages
    } catch (error) {
      console.error("[v0] Failed to get messages:", error)
      throw error
    }
  }

  return { chats, loading, error, createChat, deleteChat, createMessage, getMessages }
}

export function useDocuments() {
  const [documents, setDocuments] = useState<BackendDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      const backendDocuments: BackendDocument[] = await fetchFromAPI<BackendDocument[]>("/documents", MOCK_DOCUMENTS)
      setDocuments(backendDocuments)
      setError(null)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch documents"
      console.error("[v0] Document fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocuments()
  }, [])

  const createDocument = async (document: {
    name: string
    type: string
    size: number
    ownerId?: number
    folder?: string
    tags?: string[]
    description?: string
  }) => {
    try {
      const backendDoc = await postToAPI<BackendDocument>("/documents", {
        name: document.name,
        type: document.type,
        size: document.size,
        owner_id: document.ownerId || 1,
        folder: document.folder || null,
        tags: document.tags || [],
        description: document.description || null,
      })
      await fetchDocuments() // Refresh documents
      return backendDoc
    } catch (error) {
      console.error("[v0] Failed to create document:", error)
      throw error
    }
  }

  const updateDocument = async (documentId: number, updates: {
    name?: string
    folder?: string
    tags?: string[]
    isStarred?: boolean
    description?: string
  }) => {
    try {
      const updateData: any = {}
      if (updates.name !== undefined) updateData.name = updates.name
      if (updates.folder !== undefined) updateData.folder = updates.folder
      if (updates.tags !== undefined) updateData.tags = updates.tags
      if (updates.isStarred !== undefined) updateData.is_starred = updates.isStarred
      if (updates.description !== undefined) updateData.description = updates.description

      await putToAPI(`/documents/${documentId}`, updateData)
      await fetchDocuments() // Refresh documents
    } catch (error) {
      console.error("[v0] Failed to update document:", error)
      throw error
    }
  }

  const deleteDocument = async (documentId: number) => {
    try {
      await deleteFromAPI(`/documents/${documentId}`)
      await fetchDocuments() // Refresh documents
    } catch (error) {
      console.error("[v0] Failed to delete document:", error)
      throw error
    }
  }

  return { documents, loading, error, createDocument, updateDocument, deleteDocument }
}
