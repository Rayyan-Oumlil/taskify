package task

// Task is a piece of work in a visitor's workspace.
type Task struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Status      string `json:"status"` // pending, in-progress, completed
	Assignee    string `json:"assignee"`
	ProjectID   int    `json:"projectId"`
	Due         string `json:"due"`                   // yyyy-mm-dd
	CompletedOn string `json:"completedOn,omitempty"` // yyyy-mm-dd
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
	Today       string  `json:"today"`
}

// UpdateNoteRequest ticks or unticks a note.
type UpdateNoteRequest struct {
	Done bool `json:"done"`
}
