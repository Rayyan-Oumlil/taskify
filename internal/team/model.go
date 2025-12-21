package team

import "time"

// Team represents a team in the system
type Team struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Color     string    `json:"color"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// CreateTeamRequest represents the request to create a team
type CreateTeamRequest struct {
	Name  string `json:"name"`
	Color string `json:"color"`
}

// UpdateTeamRequest represents the request to update a team
type UpdateTeamRequest struct {
	Name  string `json:"name"`
	Color string `json:"color"`
}

// TeamMember represents a member of a team
type TeamMember struct {
	ID        int       `json:"id"`
	TeamID    int       `json:"team_id"`
	UserID    int       `json:"user_id"`
	Role      string    `json:"role"` // "member", "admin", "owner"
	CreatedAt time.Time `json:"created_at"`
}

// AddMemberRequest represents the request to add a member to a team
type AddMemberRequest struct {
	UserID int    `json:"user_id"`
	Role   string `json:"role"`
}

