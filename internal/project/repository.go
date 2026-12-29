package project

import (
	"database/sql"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

func (r *Repository) List(workspace string) ([]Project, error) {
	rows, err := database.DB.Query(`SELECT id, name, color FROM projects WHERE workspace = $1 ORDER BY id`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	projects := []Project{}
	for rows.Next() {
		var p Project
		if err := rows.Scan(&p.ID, &p.Name, &p.Color); err != nil {
			return nil, err
		}
		projects = append(projects, p)
	}
	return projects, rows.Err()
}

func (r *Repository) Create(workspace string, p Project) (Project, error) {
	err := database.DB.QueryRow(`INSERT INTO projects (workspace, name, color, user_id) VALUES ($1, $2, $3, 0) RETURNING id`,
		workspace, p.Name, p.Color).Scan(&p.ID)
	return p, err
}

func (r *Repository) Rename(workspace string, id int, name string) error {
	return changed(database.DB.Exec(`UPDATE projects SET name = $1 WHERE id = $2 AND workspace = $3`, name, id, workspace))
}

func (r *Repository) Delete(workspace string, id int) error {
	return changed(database.DB.Exec(`DELETE FROM projects WHERE id = $1 AND workspace = $2`, id, workspace))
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

// DeleteExpired removes abandoned demo workspaces.
func (r *Repository) DeleteExpired() error {
	_, err := database.DB.Exec(`DELETE FROM projects WHERE workspace <> '' AND created_at < NOW() - INTERVAL '` + demo.Retention + `'`)
	return err
}
