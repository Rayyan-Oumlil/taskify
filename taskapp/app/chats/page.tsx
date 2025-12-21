"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useChats } from "@/lib/api-hooks"
import { Search, Users, MessageCircle, Plus, Trash2 } from "lucide-react"
import { people } from "@/lib/people"

interface BackendChat {
  id: number
  name: string
  type: "individual" | "group"
  participants?: number[]
}

export default function ChatsPage() {
  const { chats: apiChats, loading, error, createChat, deleteChat } = useChats()
  const [searchQuery, setSearchQuery] = useState("")
  const [chats, setChats] = useState<BackendChat[]>([])
  const [isNewChatDialogOpen, setIsNewChatDialogOpen] = useState(false)
  const [newChatName, setNewChatName] = useState("")
  const [newChatType, setNewChatType] = useState<"individual" | "group">("group")

  useEffect(() => {
    setChats(apiChats)
  }, [apiChats])

  const filteredChats = chats.filter(
    (chat) =>
      chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chat.participants ? chat.participants.some((p) => p.toString().includes(searchQuery)) : false),
  )

  const handleCreateChat = async () => {
    if (newChatName.trim()) {
      try {
        await createChat({
          name: newChatName.trim(),
          type: newChatType,
          createdBy: 1,
        })
        setNewChatName("")
        setNewChatType("group")
        setIsNewChatDialogOpen(false)
      } catch (error) {
        console.error("Failed to create chat:", error)
      }
    }
  }

  const handleDeleteChat = async (chatId: number) => {
    if (confirm("Are you sure you want to delete this chat?")) {
      try {
        await deleteChat(chatId)
      } catch (error) {
        console.error("Failed to delete chat:", error)
      }
    }
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Chats</h1>
            <p className="text-gray-600 dark:text-gray-400">Manage your conversations and team communications</p>
          </div>
          <Button
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
            onClick={() => setIsNewChatDialogOpen(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            New Chat
          </Button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="text-gray-500 dark:text-gray-400">Loading chats...</div>
          </div>
        ) : error ? (
          <div className="flex justify-center py-12">
            <div className="text-red-500 dark:text-red-400">Error: {error}</div>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No chats found</h3>
            <p className="text-gray-600 dark:text-gray-400">Start a new conversation to begin chatting</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredChats.map((chat) => {
              const firstParticipant =
                chat.participants && chat.participants.length > 0
                  ? people.find((p) => p.id === `people_${chat.participants![0]}`) || people[0]
                  : people[0]

              return (
                <Card
                  key={chat.id}
                  className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer group"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex-1">
                      {chat.type === "individual" ? (
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={firstParticipant.imageURL || "/placeholder.svg"} />
                          <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                            {firstParticipant.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-gray-900 dark:text-white">{chat.name}</h3>
                          {chat.type === "group" && (
                            <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded">
                              {chat.participants?.length || 0} members
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {chat.type === "individual"
                            ? "Direct message"
                            : `Group chat • ${chat.participants?.length || 0} members`}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-red-600 dark:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteChat(chat.id)
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* New Chat Dialog */}
        <Dialog open={isNewChatDialogOpen} onOpenChange={setIsNewChatDialogOpen}>
          <DialogContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-gray-900 dark:text-white">Create New Chat</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="chat-name" className="text-gray-700 dark:text-gray-300">
                  Chat Name
                </Label>
                <Input
                  id="chat-name"
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  placeholder="Enter chat name"
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <Label className="text-gray-700 dark:text-gray-300 mb-2 block">Chat Type</Label>
                <div className="flex space-x-2">
                  <Button
                    type="button"
                    variant={newChatType === "individual" ? "default" : "outline"}
                    onClick={() => setNewChatType("individual")}
                    className="flex-1"
                  >
                    Individual
                  </Button>
                  <Button
                    type="button"
                    variant={newChatType === "group" ? "default" : "outline"}
                    onClick={() => setNewChatType("group")}
                    className="flex-1"
                  >
                    Group
                  </Button>
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsNewChatDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateChat}>Create Chat</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
