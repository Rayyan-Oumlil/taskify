package user

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for users
type Repository struct{}

// NewRepository creates a new user repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new user in the database
func (r *Repository) Create(user *User) error {
	query := `INSERT INTO users (username, name, email, password_hash, image_url, working_hours_start, working_hours_end, working_hours_timezone, team, created_at) 
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW()) RETURNING id, created_at`
	
	err := database.DB.QueryRow(query, user.Username, user.Name, user.Email, user.Password, user.ImageURL, user.WorkingHoursStart, user.WorkingHoursEnd, user.WorkingHoursTimezone, user.Team).Scan(
		&user.ID, &user.CreatedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a user by ID
func (r *Repository) GetByID(id int) (*User, error) {
	user := &User{}
	query := `SELECT id, username, name, email, image_url, working_hours_start, working_hours_end, working_hours_timezone, team, created_at FROM users WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&user.ID, &user.Username, &user.Name, &user.Email, &user.ImageURL, &user.WorkingHoursStart, &user.WorkingHoursEnd, &user.WorkingHoursTimezone, &user.Team, &user.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("user not found")
		}
		return nil, err
	}
	return user, nil
}

// GetByEmail retrieves a user by email
func (r *Repository) GetByEmail(email string) (*User, error) {
	user := &User{}
	query := `SELECT id, username, name, email, password_hash, image_url, working_hours_start, working_hours_end, working_hours_timezone, team, created_at FROM users WHERE email = $1`
	
	err := database.DB.QueryRow(query, email).Scan(
		&user.ID, &user.Username, &user.Name, &user.Email, &user.Password, &user.ImageURL, &user.WorkingHoursStart, &user.WorkingHoursEnd, &user.WorkingHoursTimezone, &user.Team, &user.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("user not found")
		}
		return nil, err
	}
	return user, nil
}

// GetAll retrieves all users
func (r *Repository) GetAll() ([]*User, error) {
	query := `SELECT id, username, name, email, image_url, working_hours_start, working_hours_end, working_hours_timezone, team, created_at FROM users ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []*User
	for rows.Next() {
		user := &User{}
		err := rows.Scan(
			&user.ID, &user.Username, &user.Name, &user.Email, &user.ImageURL, &user.WorkingHoursStart, &user.WorkingHoursEnd, &user.WorkingHoursTimezone, &user.Team, &user.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		users = append(users, user)
	}

	if err = rows.Err(); err != nil {
		return nil, err
	}

	return users, nil
}

