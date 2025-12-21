package project

import "time"

// Project represents a project in the system
type Project struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Color     string    `json:"color"`
	UserID    int       `json:"user_id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// CreateProjectRequest represents the request to create a project
type CreateProjectRequest struct {
	Name   string `json:"name"`
	Color  string `json:"color"`
	UserID int    `json:"user_id"`
}

// UpdateProjectRequest represents the request to update a project
type UpdateProjectRequest struct {
	Name  string `json:"name"`
	Color string `json:"color"`
}

