"use client"

import type React from "react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/dashboard-layout"
import { useProjects } from "@/lib/api-hooks"

interface Project {
  id: string
  name: string
  color: string
}

interface Note {
  id: string
  title: string
  description: string
  completed: boolean
}

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { projects: apiProjects, addProject } = useProjects()
  const [projects, setProjects] = useState<Project[]>(apiProjects)

  useEffect(() => {
    setProjects(apiProjects)
  }, [apiProjects])

  const handleAddProject = async (project: Omit<Project, "id">) => {
    try {
      await addProject(project)
      // Projects will be refreshed automatically by addProject
    } catch (error) {
      console.error("Failed to add project:", error)
      // Fallback to local state update
      setProjects([...projects, { ...project, id: Date.now().toString() }])
    }
  }

  return (
    <DashboardLayout projects={projects} onAddProject={handleAddProject}>
      {children}
    </DashboardLayout>
  )
}
