package task

import (
	"database/sql"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

func (r *Repository) List(workspace string) ([]Task, error) {
	rows, err := database.DB.Query(`SELECT id, title, COALESCE(description, ''), status, assignee, project_id,
		COALESCE(to_char(due, 'YYYY-MM-DD'), ''), COALESCE(to_char(completed_on, 'YYYY-MM-DD'), '')
		FROM tasks WHERE workspace = $1 ORDER BY id`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	tasks := []Task{}
	for rows.Next() {
		var t Task
		if err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Assignee, &t.ProjectID, &t.Due, &t.CompletedOn); err != nil {
			return nil, err
		}
		tasks = append(tasks, t)
	}
	return tasks, rows.Err()
}

func (r *Repository) Count(table, workspace string) (n int, err error) {
	// table is one of two constants from the service, never user input.
	err = database.DB.QueryRow(`SELECT COUNT(*) FROM `+table+` WHERE workspace = $1`, workspace).Scan(&n)
	return n, err
}

func (r *Repository) Create(workspace string, t Task) (Task, error) {
	err := database.DB.QueryRow(`INSERT INTO tasks (workspace, title, description, status, assignee, project_id, due, completed_on, user_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7::date, NULLIF($8, '')::date, 0) RETURNING id`,
		workspace, t.Title, t.Description, t.Status, t.Assignee, t.ProjectID, t.Due, t.CompletedOn).Scan(&t.ID)
	return t, err
}

func (r *Repository) SetStatus(workspace string, id int, status, completedOn string) error {
	return changed(database.DB.Exec(`UPDATE tasks SET status = $1, completed_on = NULLIF($2, '')::date, updated_at = NOW()
		WHERE id = $3 AND workspace = $4`, status, completedOn, id, workspace))
}

func (r *Repository) Delete(workspace string, id int) error {
	return changed(database.DB.Exec(`DELETE FROM tasks WHERE id = $1 AND workspace = $2`, id, workspace))
}

func (r *Repository) ListNotes(workspace string) ([]Note, error) {
	rows, err := database.DB.Query(`SELECT id, title, body, done FROM notes WHERE workspace = $1 ORDER BY id`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	notes := []Note{}
	for rows.Next() {
		var n Note
		if err := rows.Scan(&n.ID, &n.Title, &n.Body, &n.Done); err != nil {
			return nil, err
		}
		notes = append(notes, n)
	}
	return notes, rows.Err()
}

func (r *Repository) CreateNote(workspace string, n Note) (Note, error) {
	err := database.DB.QueryRow(`INSERT INTO notes (workspace, title, body) VALUES ($1, $2, $3) RETURNING id`,
		workspace, n.Title, n.Body).Scan(&n.ID)
	return n, err
}

func (r *Repository) SetNoteDone(workspace string, id int, done bool) error {
	return changed(database.DB.Exec(`UPDATE notes SET done = $1 WHERE id = $2 AND workspace = $3`, done, id, workspace))
}

// DeleteExpired removes abandoned demo workspaces.
func (r *Repository) DeleteExpired() error {
	for _, table := range []string{"tasks", "notes"} {
		if _, err := database.DB.Exec(`DELETE FROM ` + table + ` WHERE workspace <> '' AND created_at < NOW() - INTERVAL '` + demo.Retention + `'`); err != nil {
			return err
		}
	}
	return nil
}

func changed(result sql.Result, err error) error {
	if err != nil {
		return err
	}
	n, err := result.RowsAffected()
	if err == nil && n == 0 {
		return demo.ErrNotFound
	}
	return err
}
