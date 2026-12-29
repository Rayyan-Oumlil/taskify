package notification

import (
	"time"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

// feedSize is how many entries a workspace keeps.
const feedSize = 20

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

func (r *Repository) List(workspace string) ([]Notification, error) {
	rows, err := database.DB.Query(`SELECT id, actor, message, created_at FROM notifications
		WHERE workspace = $1 ORDER BY created_at DESC, id DESC LIMIT $2`, workspace, feedSize)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []Notification{}
	for rows.Next() {
		var n Notification
		if err := rows.Scan(&n.ID, &n.Actor, &n.Message, &n.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, n)
	}
	return items, rows.Err()
}

// Create adds an entry dated ago before now and drops entries beyond the feed size.
func (r *Repository) Create(workspace string, n Notification, ago time.Duration) (Notification, error) {
	err := database.DB.QueryRow(`INSERT INTO notifications (workspace, actor, message, user_id, created_at)
		VALUES ($1, $2, $3, 0, NOW() - make_interval(mins => $4)) RETURNING id, created_at`,
		workspace, n.Actor, n.Message, int(ago.Minutes())).Scan(&n.ID, &n.CreatedAt)
	if err != nil {
		return n, err
	}
	_, err = database.DB.Exec(`DELETE FROM notifications WHERE workspace = $1 AND id NOT IN
		(SELECT id FROM notifications WHERE workspace = $1 ORDER BY created_at DESC, id DESC LIMIT $2)`, workspace, feedSize)
	return n, err
}

// DeleteExpired removes abandoned demo workspaces.
func (r *Repository) DeleteExpired() error {
	_, err := database.DB.Exec(`DELETE FROM notifications WHERE workspace <> '' AND created_at < NOW() - INTERVAL '` + demo.Retention + `'`)
	return err
}
