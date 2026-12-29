package notification

import "time"

// Notification is one line of a workspace's activity feed.
type Notification struct {
	ID        int       `json:"id"`
	Actor     string    `json:"actor"`
	Message   string    `json:"message"`
	CreatedAt time.Time `json:"createdAt"`
}
