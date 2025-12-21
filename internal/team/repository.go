package team

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for teams
type Repository struct{}

// NewRepository creates a new team repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new team in the database
func (r *Repository) Create(team *Team) error {
	query := `INSERT INTO teams (name, color, created_at, updated_at) 
			  VALUES ($1, $2, NOW(), NOW()) RETURNING id, created_at, updated_at`
	
	err := database.DB.QueryRow(query, team.Name, team.Color).Scan(
		&team.ID, &team.CreatedAt, &team.UpdatedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a team by ID
func (r *Repository) GetByID(id int) (*Team, error) {
	team := &Team{}
	query := `SELECT id, name, color, created_at, updated_at 
			  FROM teams WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&team.ID, &team.Name, &team.Color, &team.CreatedAt, &team.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("team not found")
		}
		return nil, err
	}
	return team, nil
}

// GetAll retrieves all teams
func (r *Repository) GetAll() ([]*Team, error) {
	query := `SELECT id, name, color, created_at, updated_at 
			  FROM teams ORDER BY name ASC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var teams []*Team
	for rows.Next() {
		team := &Team{}
		err := rows.Scan(
			&team.ID, &team.Name, &team.Color, &team.CreatedAt, &team.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		teams = append(teams, team)
	}

	return teams, nil
}

// Update updates an existing team
func (r *Repository) Update(id int, team *Team) error {
	query := `UPDATE teams SET name = $1, color = $2, updated_at = NOW() 
			  WHERE id = $3 RETURNING updated_at`
	
	err := database.DB.QueryRow(query, team.Name, team.Color, id).Scan(
		&team.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errors.New("team not found")
		}
		return err
	}
	return nil
}

// Delete removes a team from the database
func (r *Repository) Delete(id int) error {
	query := `DELETE FROM teams WHERE id = $1`
	result, err := database.DB.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("team not found")
	}

	return nil
}

// AddMember adds a user to a team
func (r *Repository) AddMember(teamID int, userID int, role string) error {
	query := `INSERT INTO team_members (team_id, user_id, role, created_at) 
			  VALUES ($1, $2, $3, NOW()) 
			  ON CONFLICT (team_id, user_id) DO UPDATE SET role = $3`
	
	_, err := database.DB.Exec(query, teamID, userID, role)
	return err
}

// GetMembers retrieves all members of a team
func (r *Repository) GetMembers(teamID int) ([]*TeamMember, error) {
	query := `SELECT id, team_id, user_id, role, created_at 
			  FROM team_members WHERE team_id = $1 ORDER BY created_at ASC`
	
	rows, err := database.DB.Query(query, teamID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var members []*TeamMember
	for rows.Next() {
		member := &TeamMember{}
		err := rows.Scan(
			&member.ID, &member.TeamID, &member.UserID, &member.Role, &member.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		members = append(members, member)
	}

	return members, nil
}

// RemoveMember removes a user from a team
func (r *Repository) RemoveMember(teamID int, userID int) error {
	query := `DELETE FROM team_members WHERE team_id = $1 AND user_id = $2`
	result, err := database.DB.Exec(query, teamID, userID)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("member not found")
	}

	return nil
}

