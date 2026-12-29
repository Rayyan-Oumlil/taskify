package document

import "taskapp/pkg/demo"

const (
	maxDocuments = 100
	// MaxFile is the largest file a visitor can upload.
	MaxFile      = 3 << 20
	maxWorkspace = 15 << 20
	maxTotal     = 1 << 30
)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Document, error) { return s.repo.List(workspace) }

func (s *Service) Create(workspace string, d Document) (Document, error) {
	var err error
	if d.Name, err = demo.Text("name", d.Name, 200, true); err != nil {
		return Document{}, err
	}
	if d.Size < 0 || d.ProjectID < 1 {
		return Document{}, demo.Invalid("size and project are required")
	}
	if _, err = demo.Date("added", d.Added); err != nil {
		return Document{}, err
	}
	if d.Contents != nil {
		if len(d.Contents) > MaxFile {
			return Document{}, demo.Invalid("file is larger than 3 MB")
		}
		d.Size = int64(len(d.Contents))
		if err := s.roomFor(workspace, d.Size); err != nil {
			return Document{}, err
		}
	}
	existing, err := s.repo.List(workspace)
	if err != nil {
		return Document{}, err
	}
	if len(existing) >= maxDocuments {
		return Document{}, demo.ErrLimit
	}
	d.Owner = "me"
	return s.repo.Create(workspace, d)
}

func (s *Service) roomFor(workspace string, size int64) error {
	if err := s.repo.Purge(workspace); err != nil {
		return err
	}
	own, total, err := s.repo.Used(workspace)
	if err == nil && (own+size > maxWorkspace || total+size > maxTotal) {
		return demo.ErrLimit
	}
	return err
}

func (s *Service) Contents(workspace string, id int) ([]byte, error) {
	return s.repo.Contents(workspace, id)
}

func (s *Service) Delete(workspace string, id int) error { return s.repo.Delete(workspace, id) }

// Restore brings back a file deleted a moment ago.
func (s *Service) Restore(workspace string, id int) error { return s.repo.Restore(workspace, id) }

// DeleteProject removes every document of a project.
func (s *Service) DeleteProject(workspace string, projectID int) error {
	return s.repo.DeleteProject(workspace, projectID)
}
