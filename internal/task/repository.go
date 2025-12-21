package task

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for tasks
type Repository struct{}

// NewRepository creates a new task repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new task in the database
func (r *Repository) Create(task *Task) error {
	query := `INSERT INTO tasks (title, description, status, user_id, created_at, updated_at) 
			  VALUES ($1, $2, $3, $4, NOW(), NOW()) RETURNING id, created_at, updated_at`
	
	err := database.DB.QueryRow(query, task.Title, task.Description, task.Status, task.UserID).Scan(
		&task.ID, &task.CreatedAt, &task.UpdatedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a task by ID
func (r *Repository) GetByID(id int) (*Task, error) {
	task := &Task{}
	query := `SELECT id, title, description, status, user_id, created_at, updated_at 
			  FROM tasks WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&task.ID, &task.Title, &task.Description, &task.Status,
		&task.UserID, &task.CreatedAt, &task.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("task not found")
		}
		return nil, err
	}
	return task, nil
}

// GetAll retrieves all tasks
func (r *Repository) GetAll() ([]*Task, error) {
	query := `SELECT id, title, description, status, user_id, created_at, updated_at 
			  FROM tasks ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tasks []*Task
	for rows.Next() {
		task := &Task{}
		err := rows.Scan(
			&task.ID, &task.Title, &task.Description, &task.Status,
			&task.UserID, &task.CreatedAt, &task.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		tasks = append(tasks, task)
	}

	return tasks, nil
}

// Update updates an existing task
func (r *Repository) Update(id int, task *Task) error {
	query := `UPDATE tasks SET title = $1, description = $2, status = $3, updated_at = NOW() 
			  WHERE id = $4 RETURNING updated_at`
	
	err := database.DB.QueryRow(query, task.Title, task.Description, task.Status, id).Scan(
		&task.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errors.New("task not found")
		}
		return err
	}
	return nil
}

// Delete removes a task from the database
func (r *Repository) Delete(id int) error {
	query := `DELETE FROM tasks WHERE id = $1`
	result, err := database.DB.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("task not found")
	}

	return nil
}

