package document

// Document is a file's metadata. The demo never stores file contents.
type Document struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Size      int64  `json:"size"`
	Owner     string `json:"owner"`
	ProjectID int    `json:"projectId"`
	Added     string `json:"added"` // yyyy-mm-dd
}
