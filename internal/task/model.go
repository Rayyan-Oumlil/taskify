package task

import "time"

// Task is a piece of work in a visitor's workspace.
type Task struct {
	ID          int       `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Status      string    `json:"status"`   // pending, in-progress, completed
	Priority    string    `json:"priority"` // low, medium, high
	Assignee    string    `json:"assignee"`
	ProjectID   int       `json:"projectId"`
	Due         string    `json:"due"`                   // yyyy-mm-dd
	CompletedOn string    `json:"completedOn,omitempty"` // yyyy-mm-dd
	Checklist   []Step    `json:"checklist"`
	Comments    []Comment `json:"comments"`
}

// Step is one line of a task's checklist.
type Step struct {
	Text string `json:"text"`
	Done bool   `json:"done"`
}

// Comment is what someone wrote on a task. At is set by the server.
type Comment struct {
	Author string    `json:"author"`
	Text   string    `json:"text"`
	At     time.Time `json:"at"`
}

// Note is a short reminder shown next to the task list.
type Note struct {
	ID    int    `json:"id"`
	Title string `json:"title"`
	Body  string `json:"body"`
	Done  bool   `json:"done"`
}

// UpdateTaskRequest changes the fields it names and leaves the others alone. Today is the
// visitor's date, needed when the status changes.
type UpdateTaskRequest struct {
	Title       *string `json:"title"`
	Description *string `json:"description"`
	Assignee    *string `json:"assignee"`
	ProjectID   *int    `json:"projectId"`
	Due         *string `json:"due"`
	Status      *string `json:"status"`
	Priority    *string `json:"priority"`
	Checklist   *[]Step `json:"checklist"`
	Today       string  `json:"today"`
}

// CommentRequest adds a comment from the visitor.
type CommentRequest struct {
	Text string `json:"text"`
}

// UpdateNoteRequest ticks or unticks a note.
type UpdateNoteRequest struct {
	Done bool `json:"done"`
}
