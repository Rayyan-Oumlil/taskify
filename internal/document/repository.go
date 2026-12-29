package document

import (
	"database/sql"
	"errors"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

func (r *Repository) List(workspace string) ([]Document, error) {
	rows, err := database.DB.Query(`SELECT id, name, size, owner, project_id, COALESCE(to_char(added_on, 'YYYY-MM-DD'), ''), contents IS NOT NULL
		FROM documents WHERE workspace = $1 AND deleted_at IS NULL ORDER BY added_on DESC, id DESC`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	docs := []Document{}
	for rows.Next() {
		var d Document
		if err := rows.Scan(&d.ID, &d.Name, &d.Size, &d.Owner, &d.ProjectID, &d.Added, &d.Stored); err != nil {
			return nil, err
		}
		docs = append(docs, d)
	}
	return docs, rows.Err()
}

func (r *Repository) Create(workspace string, d Document) (Document, error) {
	err := database.DB.QueryRow(`INSERT INTO documents (workspace, name, type, size, owner, project_id, added_on, contents, owner_id)
		VALUES ($1, $2, 'file', $3, $4, $5, $6::date, $7, 0) RETURNING id`,
		workspace, d.Name, d.Size, d.Owner, d.ProjectID, d.Added, d.Contents).Scan(&d.ID)
	d.Stored, d.Contents = d.Contents != nil, nil
	return d, err
}

// Used returns the bytes stored for one workspace and for all of them, files that can still be restored included.
func (r *Repository) Used(workspace string) (own, total int64, err error) {
	err = database.DB.QueryRow(`SELECT COALESCE(SUM(size) FILTER (WHERE workspace = $1), 0), COALESCE(SUM(size), 0)
		FROM documents WHERE contents IS NOT NULL`, workspace).Scan(&own, &total)
	return own, total, err
}

func (r *Repository) Contents(workspace string, id int) (contents []byte, err error) {
	err = database.DB.QueryRow(`SELECT contents FROM documents WHERE id = $1 AND workspace = $2 AND deleted_at IS NULL AND contents IS NOT NULL`,
		id, workspace).Scan(&contents)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, demo.ErrNotFound
	}
	return contents, err
}

// Purge removes for good the files deleted too long ago to be restored.
func (r *Repository) Purge(workspace string) error {
	_, err := database.DB.Exec(`DELETE FROM documents WHERE workspace = $1 AND deleted_at < NOW() - INTERVAL '`+demo.UndoWindow+`'`, workspace)
	return err
}

// Delete hides a file so it can be restored.
func (r *Repository) Delete(workspace string, id int) error {
	return changed(database.DB.Exec(`UPDATE documents SET deleted_at = NOW() WHERE id = $1 AND workspace = $2 AND deleted_at IS NULL`, id, workspace))
}

// Restore also accepts a file that was never deleted: the visitor wants it there, and it is.
func (r *Repository) Restore(workspace string, id int) error {
	return changed(database.DB.Exec(`UPDATE documents SET deleted_at = NULL WHERE id = $1 AND workspace = $2`, id, workspace))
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

func (r *Repository) DeleteProject(workspace string, projectID int) error {
	_, err := database.DB.Exec(`DELETE FROM documents WHERE project_id = $1 AND workspace = $2`, projectID, workspace)
	return err
}

// DeleteExpired removes abandoned demo workspaces.
func (r *Repository) DeleteExpired() error {
	_, err := database.DB.Exec(`DELETE FROM documents WHERE workspace <> '' AND created_at < NOW() - INTERVAL '` + demo.Retention + `'`)
	return err
}
