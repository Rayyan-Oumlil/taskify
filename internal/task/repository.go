package task

import (
	"database/sql"
	"encoding/json"
	"errors"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

const columns = `id, title, COALESCE(description, ''), status, priority, assignee, project_id,
	COALESCE(to_char(due, 'YYYY-MM-DD'), ''), COALESCE(to_char(completed_on, 'YYYY-MM-DD'), ''), checklist, comments`

func scan(row interface{ Scan(...any) error }) (t Task, err error) {
	var checklist, comments []byte
	if err = row.Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Priority, &t.Assignee, &t.ProjectID, &t.Due, &t.CompletedOn, &checklist, &comments); err != nil {
		return t, err
	}
	return t, errors.Join(json.Unmarshal(checklist, &t.Checklist), json.Unmarshal(comments, &t.Comments))
}

func (r *Repository) List(workspace string) ([]Task, error) {
	rows, err := database.DB.Query(`SELECT `+columns+` FROM tasks WHERE workspace = $1 AND deleted_at IS NULL ORDER BY id`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	tasks := []Task{}
	for rows.Next() {
		t, err := scan(rows)
		if err != nil {
			return nil, err
		}
		tasks = append(tasks, t)
	}
	return tasks, rows.Err()
}

func (r *Repository) CountTasks(workspace string) (n int, err error) {
	err = database.DB.QueryRow(`SELECT COUNT(*) FROM tasks WHERE workspace = $1 AND deleted_at IS NULL`, workspace).Scan(&n)
	return n, err
}

func (r *Repository) CountNotes(workspace string) (n int, err error) {
	err = database.DB.QueryRow(`SELECT COUNT(*) FROM notes WHERE workspace = $1`, workspace).Scan(&n)
	return n, err
}

func (r *Repository) Create(workspace string, t Task) (Task, error) {
	checklist, comments, err := encode(t)
	if err != nil {
		return t, err
	}
	err = database.DB.QueryRow(`INSERT INTO tasks (workspace, title, description, status, priority, assignee, project_id, due, completed_on, checklist, comments, user_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, NULLIF($9, '')::date, $10, $11, 0) RETURNING id`,
		workspace, t.Title, t.Description, t.Status, t.Priority, t.Assignee, t.ProjectID, t.Due, t.CompletedOn, checklist, comments).Scan(&t.ID)
	return t, err
}

func encode(t Task) (checklist, comments string, err error) {
	a, errA := json.Marshal(t.Checklist)
	b, errB := json.Marshal(t.Comments)
	return string(a), string(b), errors.Join(errA, errB)
}

func (r *Repository) Get(workspace string, id int) (Task, error) {
	t, err := scan(database.DB.QueryRow(`SELECT `+columns+` FROM tasks WHERE id = $1 AND workspace = $2 AND deleted_at IS NULL`, id, workspace))
	if errors.Is(err, sql.ErrNoRows) {
		return Task{}, demo.ErrNotFound
	}
	return t, err
}

func (r *Repository) Update(workspace string, t Task) error {
	checklist, _, err := encode(t)
	if err != nil {
		return err
	}
	return changed(database.DB.Exec(`UPDATE tasks SET title = $1, description = $2, status = $3, priority = $4, assignee = $5, project_id = $6,
		due = $7::date, completed_on = NULLIF($8, '')::date, checklist = $9, updated_at = NOW() WHERE id = $10 AND workspace = $11 AND deleted_at IS NULL`,
		t.Title, t.Description, t.Status, t.Priority, t.Assignee, t.ProjectID, t.Due, t.CompletedOn, checklist, t.ID, workspace))
}

// AddComment appends in one statement, so two comments sent together are both kept.
func (r *Repository) AddComment(workspace string, id int, comment Comment) error {
	encoded, err := json.Marshal([]Comment{comment})
	if err != nil {
		return err
	}
	return changed(database.DB.Exec(`UPDATE tasks SET comments = comments || $1::jsonb, updated_at = NOW()
		WHERE id = $2 AND workspace = $3 AND deleted_at IS NULL`, string(encoded), id, workspace))
}

// Delete hides a task so it can be restored, and removes for good those hidden a while ago.
func (r *Repository) Delete(workspace string, id int) error {
	if _, err := database.DB.Exec(`DELETE FROM tasks WHERE workspace = $1 AND deleted_at < NOW() - INTERVAL '`+demo.UndoWindow+`'`, workspace); err != nil {
		return err
	}
	return changed(database.DB.Exec(`UPDATE tasks SET deleted_at = NOW() WHERE id = $1 AND workspace = $2 AND deleted_at IS NULL`, id, workspace))
}

// Restore also accepts a task that was never deleted: the visitor wants it there, and it is.
func (r *Repository) Restore(workspace string, id int) error {
	return changed(database.DB.Exec(`UPDATE tasks SET deleted_at = NULL WHERE id = $1 AND workspace = $2`, id, workspace))
}

func (r *Repository) DeleteProject(workspace string, projectID int) error {
	_, err := database.DB.Exec(`DELETE FROM tasks WHERE project_id = $1 AND workspace = $2`, projectID, workspace)
	return err
}

func (r *Repository) DeleteNote(workspace string, id int) error {
	return changed(database.DB.Exec(`DELETE FROM notes WHERE id = $1 AND workspace = $2`, id, workspace))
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
