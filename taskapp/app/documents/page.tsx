"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useDocuments } from "@/lib/api-hooks"
import { Search, Grid3X3, List, Upload, FolderPlus, FileText, Trash2, Star } from "lucide-react"
import { people } from "@/lib/people"

type ViewMode = "grid" | "list"

interface BackendDocument {
  id: number
  name: string
  type: string
  size: number
  owner_id: number
}

interface Document extends BackendDocument {
  isStarred?: boolean
  folder?: string
  tags?: string[]
  modifiedAt?: string
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
}

export default function DocumentsPage() {
  const { documents: apiDocuments, loading, error, createDocument, updateDocument, deleteDocument } = useDocuments()
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [documents, setDocuments] = useState<Document[]>([])
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false)
  const [newDocumentName, setNewDocumentName] = useState("")
  const [newFolderName, setNewFolderName] = useState("")

  useEffect(() => {
    const convertedDocs: Document[] = apiDocuments.map((doc) => ({
      ...doc,
      isStarred: false,
      folder: "General",
      tags: [],
      modifiedAt: new Date().toISOString(),
    }))
    setDocuments(convertedDocs)
  }, [apiDocuments])

  const filteredDocuments = documents.filter(
    (doc) =>
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.type.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleUploadDocument = async () => {
    if (newDocumentName.trim()) {
      try {
        // Extract file extension to determine type
        const extension = newDocumentName.split(".").pop()?.toLowerCase() || "txt"
        const typeMap: Record<string, string> = {
          pdf: "pdf",
          doc: "docx",
          docx: "docx",
          xls: "xlsx",
          xlsx: "xlsx",
          ppt: "pptx",
          pptx: "pptx",
          txt: "txt",
          jpg: "jpg",
          jpeg: "jpg",
          png: "png",
          mp4: "mp4",
          zip: "zip",
          figma: "figma",
        }
        const docType = typeMap[extension] || "txt"

        await createDocument({
          name: newDocumentName.trim(),
          type: docType,
          size: 0, // Will be set by actual file upload
          ownerId: 1,
        })
        setNewDocumentName("")
        setIsUploadDialogOpen(false)
      } catch (error) {
        console.error("Failed to upload document:", error)
      }
    }
  }

  const handleCreateFolder = async () => {
    if (newFolderName.trim()) {
      try {
        await createDocument({
          name: newFolderName.trim(),
          type: "folder",
          size: 0,
          ownerId: 1,
          folder: newFolderName.trim(),
        })
        setNewFolderName("")
        setIsFolderDialogOpen(false)
      } catch (error) {
        console.error("Failed to create folder:", error)
      }
    }
  }

  const handleDeleteDocument = async (docId: number) => {
    if (confirm("Are you sure you want to delete this document?")) {
      try {
        await deleteDocument(docId)
      } catch (error) {
        console.error("Failed to delete document:", error)
      }
    }
  }

  const handleToggleStar = async (docId: number, isStarred: boolean) => {
    try {
      await updateDocument(docId, { isStarred: !isStarred })
    } catch (error) {
      console.error("Failed to toggle star:", error)
    }
  }

  const DocumentCard = ({ doc }: { doc: Document }) => {
    const owner = people.find((p) => p.id === `people_${doc.owner_id}`) || people[0]

    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:shadow-md transition-all cursor-pointer group">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600 dark:text-blue-300" />
            </div>
            <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation()
                  handleToggleStar(doc.id, doc.isStarred || false)
                }}
              >
                <Star className={`w-3 h-3 ${doc.isStarred ? "fill-yellow-400 text-yellow-400" : ""}`} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-red-600 dark:text-red-400"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteDocument(doc.id)
                }}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="font-medium text-gray-900 dark:text-white text-sm truncate" title={doc.name}>
              {doc.name}
            </h3>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{formatFileSize(doc.size)}</span>
              <span>{doc.type}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Avatar className="w-5 h-5">
                <AvatarImage src={owner.imageURL || "/placeholder.svg"} />
                <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white text-xs">
                  {owner.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("") || "U"}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{owner.name}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const DocumentListItem = ({ doc }: { doc: Document }) => {
    const owner = people.find((p) => p.id === `people_${doc.owner_id}`) || people[0]

    return (
      <div className="flex items-center space-x-4 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg">
        <FileText className="w-5 h-5 text-blue-600 dark:text-blue-300 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 dark:text-white truncate">{doc.name}</h3>
          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mt-1">
            <span>{formatFileSize(doc.size)}</span>
            <span>{doc.type}</span>
            <span>{doc.folder}</span>
          </div>
        </div>
        <div className="flex items-center space-x-3 flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Avatar className="w-6 h-6">
              <AvatarImage src={owner.imageURL || "/placeholder.svg"} />
              <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white text-xs">
                {owner.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("") || "U"}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-gray-600 dark:text-gray-300 hidden sm:block">{owner.name}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Documents</h1>
        <p className="text-gray-600 dark:text-gray-400">Manage and organize your project files</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <Input
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* View Mode */}
          <div className="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg p-1 bg-white dark:bg-gray-800">
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="h-8 px-3"
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className="h-8 px-3"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>

          {/* Action Buttons */}
          <Button
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
            onClick={() => setIsUploadDialogOpen(true)}
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload
          </Button>

          <Button
            variant="outline"
            className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-transparent"
            onClick={() => setIsFolderDialogOpen(true)}
          >
            <FolderPlus className="w-4 h-4 mr-2" />
            New Folder
          </Button>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {loading
            ? "Loading documents..."
            : error
              ? `Error: ${error}`
              : `Showing ${filteredDocuments.length} documents`}
        </p>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="text-gray-500 dark:text-gray-400">Loading documents...</div>
          </div>
        ) : error ? (
          <div className="flex justify-center py-12">
            <div className="text-red-500 dark:text-red-400">Error: {error}</div>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No documents found</h3>
            <p className="text-gray-600 dark:text-gray-400">Upload or create documents to get started</p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredDocuments.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredDocuments.map((doc) => (
              <DocumentListItem key={doc.id} doc={doc} />
            ))}
          </div>
        )}
      </div>

      {/* Upload Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-gray-900 dark:text-white">Upload Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="document-name" className="text-gray-700 dark:text-gray-300">
                Document Name
              </Label>
              <Input
                id="document-name"
                value={newDocumentName}
                onChange={(e) => setNewDocumentName(e.target.value)}
                placeholder="Enter document name (e.g., report.pdf)"
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUploadDocument}>Upload</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Folder Dialog */}
      <Dialog open={isFolderDialogOpen} onOpenChange={setIsFolderDialogOpen}>
        <DialogContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-gray-900 dark:text-white">Create New Folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="folder-name" className="text-gray-700 dark:text-gray-300">
                Folder Name
              </Label>
              <Input
                id="folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Enter folder name"
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsFolderDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateFolder}>Create Folder</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
