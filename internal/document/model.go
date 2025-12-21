package document

import "time"

// Document represents a document in the system
type Document struct {
	ID          int       `json:"id"`
	Name        string    `json:"name"`
	Type        string    `json:"type"` // pdf, docx, xlsx, pptx, txt, jpg, png, mp4, zip, figma
	Size        int64     `json:"size"` // in bytes
	OwnerID     int       `json:"owner_id"`
	Folder      *string   `json:"folder,omitempty"`
	Tags        []string  `json:"tags"`
	IsStarred   bool      `json:"is_starred"`
	Thumbnail   *string   `json:"thumbnail,omitempty"`
	Description *string   `json:"description,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	ModifiedAt  time.Time `json:"modified_at"`
}

// CreateDocumentRequest represents the request to create a document
type CreateDocumentRequest struct {
	Name        string   `json:"name"`
	Type        string   `json:"type"`
	Size        int64    `json:"size"`
	OwnerID     int      `json:"owner_id"`
	Folder      *string  `json:"folder,omitempty"`
	Tags        []string `json:"tags,omitempty"`
	Thumbnail   *string  `json:"thumbnail,omitempty"`
	Description *string  `json:"description,omitempty"`
}

// UpdateDocumentRequest represents the request to update a document
type UpdateDocumentRequest struct {
	Name        *string  `json:"name,omitempty"`
	Folder      *string  `json:"folder,omitempty"`
	Tags        []string `json:"tags,omitempty"`
	IsStarred   *bool    `json:"is_starred,omitempty"`
	Description *string  `json:"description,omitempty"`
}

