package notification

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for notifications
type Repository struct{}

// NewRepository creates a new notification repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new notification in the database
func (r *Repository) Create(notification *Notification) error {
	query := `INSERT INTO notifications (user_id, message, task_id, read, created_at) 
			  VALUES ($1, $2, $3, $4, NOW()) RETURNING id, created_at`
	
	err := database.DB.QueryRow(query, notification.UserID, notification.Message, 
		notification.TaskID, notification.Read).Scan(&notification.ID, &notification.CreatedAt)
	if err != nil {
		return err
	}
	return nil
}

// GetByUserID retrieves all notifications for a user
func (r *Repository) GetByUserID(userID int) ([]*Notification, error) {
	query := `SELECT id, user_id, message, task_id, read, created_at 
			  FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var notifications []*Notification
	for rows.Next() {
		notification := &Notification{}
		var taskID sql.NullInt64
		err := rows.Scan(
			&notification.ID, &notification.UserID, &notification.Message,
			&taskID, &notification.Read, &notification.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		if taskID.Valid {
			taskIDInt := int(taskID.Int64)
			notification.TaskID = &taskIDInt
		}
		notifications = append(notifications, notification)
	}

	return notifications, nil
}

// GetByID retrieves a notification by ID
func (r *Repository) GetByID(id int) (*Notification, error) {
	notification := &Notification{}
	var taskID sql.NullInt64
	query := `SELECT id, user_id, message, task_id, read, created_at 
			  FROM notifications WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&notification.ID, &notification.UserID, &notification.Message,
		&taskID, &notification.Read, &notification.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("notification not found")
		}
		return nil, err
	}
	if taskID.Valid {
		taskIDInt := int(taskID.Int64)
		notification.TaskID = &taskIDInt
	}
	return notification, nil
}

