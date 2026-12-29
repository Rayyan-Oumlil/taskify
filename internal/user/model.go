package user

import "time"

// User represents a user in the system
type User struct {
	ID                   int       `json:"id"`
	Username             string    `json:"username"` // Keep for backward compatibility
	Name                 string    `json:"name"`     // Display name
	Email                string    `json:"email"`
	Password             string    `json:"-"` // Never serialize password
	ImageURL             *string   `json:"image_url,omitempty"`
	WorkingHoursStart    *string   `json:"working_hours_start,omitempty"`    // Format: "09:00"
	WorkingHoursEnd      *string   `json:"working_hours_end,omitempty"`      // Format: "17:00"
	WorkingHoursTimezone *string   `json:"working_hours_timezone,omitempty"` // Format: "UTC"
	Team                 *string   `json:"team,omitempty"`                   // Team ID: "dev", "qa", "design", etc.
	CreatedAt            time.Time `json:"created_at"`
}

// CreateUserRequest represents the request to create a user
type CreateUserRequest struct {
	Username             string  `json:"username"`
	Name                 string  `json:"name"`
	Email                string  `json:"email"`
	Password             string  `json:"password"`
	ImageURL             *string `json:"image_url,omitempty"`
	WorkingHoursStart    *string `json:"working_hours_start,omitempty"`
	WorkingHoursEnd      *string `json:"working_hours_end,omitempty"`
	WorkingHoursTimezone *string `json:"working_hours_timezone,omitempty"`
	Team                 *string `json:"team,omitempty"`
}

// LoginRequest represents the request to login
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginResponse represents the response after successful login
type LoginResponse struct {
	User  *User  `json:"user"`
	Token string `json:"token"` // In a real app, this would be a JWT
}
