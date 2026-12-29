package chat

import "time"

// Chat is a conversation with its messages. Person is empty for group chats.
type Chat struct {
	ID       int       `json:"id"`
	Name     string    `json:"name"`
	Person   string    `json:"person,omitempty"`
	Unread   int       `json:"unread"`
	Messages []Message `json:"messages"`
}

// Message is one line of a conversation.
type Message struct {
	ID         int       `json:"id"`
	Sender     string    `json:"sender"`
	Content    string    `json:"content"`
	Attachment string    `json:"attachment,omitempty"`
	CreatedAt  time.Time `json:"createdAt"`
}
