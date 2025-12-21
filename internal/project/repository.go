package project

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for projects
type Repository struct{}

// NewRepository creates a new project repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new project in the database
func (r *Repository) Create(project *Project) error {
	query := `INSERT INTO projects (name, color, user_id, created_at, updated_at) 
			  VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, created_at, updated_at`
	
	err := database.DB.QueryRow(query, project.Name, project.Color, project.UserID).Scan(
		&project.ID, &project.CreatedAt, &project.UpdatedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a project by ID
func (r *Repository) GetByID(id int) (*Project, error) {
	project := &Project{}
	query := `SELECT id, name, color, user_id, created_at, updated_at 
			  FROM projects WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&project.ID, &project.Name, &project.Color, &project.UserID,
		&project.CreatedAt, &project.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("project not found")
		}
		return nil, err
	}
	return project, nil
}

// GetAll retrieves all projects
func (r *Repository) GetAll() ([]*Project, error) {
	query := `SELECT id, name, color, user_id, created_at, updated_at 
			  FROM projects ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var projects []*Project
	for rows.Next() {
		project := &Project{}
		err := rows.Scan(
			&project.ID, &project.Name, &project.Color, &project.UserID,
			&project.CreatedAt, &project.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		projects = append(projects, project)
	}

	return projects, nil
}

// GetByUserID retrieves all projects for a user
func (r *Repository) GetByUserID(userID int) ([]*Project, error) {
	query := `SELECT id, name, color, user_id, created_at, updated_at 
			  FROM projects WHERE user_id = $1 ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var projects []*Project
	for rows.Next() {
		project := &Project{}
		err := rows.Scan(
			&project.ID, &project.Name, &project.Color, &project.UserID,
			&project.CreatedAt, &project.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		projects = append(projects, project)
	}

	return projects, nil
}

// Update updates an existing project
func (r *Repository) Update(id int, project *Project) error {
	query := `UPDATE projects SET name = $1, color = $2, updated_at = NOW() 
			  WHERE id = $3 RETURNING updated_at`
	
	err := database.DB.QueryRow(query, project.Name, project.Color, id).Scan(
		&project.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errors.New("project not found")
		}
		return err
	}
	return nil
}

// Delete removes a project from the database
func (r *Repository) Delete(id int) error {
	query := `DELETE FROM projects WHERE id = $1`
	result, err := database.DB.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("project not found")
	}

	return nil
}

