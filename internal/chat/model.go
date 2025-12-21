package chat

import "time"

// Chat represents a chat/conversation in the system
type Chat struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Type      string    `json:"type"` // "direct", "group"
	CreatedBy int       `json:"created_by"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Message represents a message in a chat
type Message struct {
	ID        int       `json:"id"`
	ChatID    int       `json:"chat_id"`
	UserID    int       `json:"user_id"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"created_at"`
}

// CreateChatRequest represents the request to create a chat
type CreateChatRequest struct {
	Name      string `json:"name"`
	Type      string `json:"type"` // "direct" or "group"
	CreatedBy int    `json:"created_by"`
}

// CreateMessageRequest represents the request to create a message
type CreateMessageRequest struct {
	ChatID  int    `json:"chat_id"`
	UserID  int    `json:"user_id"`
	Content string `json:"content"`
}

// ChatParticipant represents a participant in a chat
type ChatParticipant struct {
	ID        int       `json:"id"`
	ChatID    int       `json:"chat_id"`
	UserID    int       `json:"user_id"`
	JoinedAt  time.Time `json:"joined_at"`
}

// AddParticipantRequest represents the request to add a participant
type AddParticipantRequest struct {
	UserID int `json:"user_id"`
}

