package document

// Document is a file. A list never carries the contents; Stored says whether there are any.
type Document struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Size      int64  `json:"size"`
	Owner     string `json:"owner"`
	ProjectID int    `json:"projectId"`
	Added     string `json:"added"` // yyyy-mm-dd
	Stored    bool   `json:"stored"`
	// Contents travels as base64 in an upload.
	Contents []byte `json:"contents,omitempty"`
}
