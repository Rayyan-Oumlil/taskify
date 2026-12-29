package project

// Project groups tasks and documents in a visitor's workspace.
type Project struct {
	ID    int    `json:"id"`
	Name  string `json:"name"`
	Color string `json:"color"`
}
