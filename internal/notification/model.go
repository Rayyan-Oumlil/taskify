package notification

import "time"

// Notification represents a notification in the system
type Notification struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	Message   string    `json:"message"`
	TaskID    *int      `json:"task_id,omitempty"`
	Read      bool      `json:"read"`
	CreatedAt time.Time `json:"created_at"`
}

// CreateNotificationRequest represents the request to create a notification
type CreateNotificationRequest struct {
	UserID  int    `json:"user_id"`
	Message string `json:"message"`
	TaskID  *int   `json:"task_id,omitempty"`
}

