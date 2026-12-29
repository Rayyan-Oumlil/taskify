package document

import "taskapp/pkg/demo"

const maxDocuments = 100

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

func (s *Service) Delete(workspace string, id int) error { return s.repo.Delete(workspace, id) }

// DeleteProject removes every document of a project.
func (s *Service) DeleteProject(workspace string, projectID int) error {
	return s.repo.DeleteProject(workspace, projectID)
}

// Seed adds the sample files. Project ids: event planning, breakfast plan, website redesign.
func (s *Service) Seed(workspace string, req demo.SeedRequest) error {
	today, err := demo.Date("today", req.Today)
	if err != nil {
		return err
	}
	if len(req.Projects) != 3 {
		return demo.Invalid("expected three projects")
	}
	if err := s.repo.DeleteExpired(); err != nil {
		return err
	}
	event, website := req.Projects[0], req.Projects[2]
	for _, d := range []Document{
		{Name: "Q1 Report.pdf", Owner: "ar", Size: 2_048_000, ProjectID: event, Added: req.Today},
		{Name: "Design Guidelines.fig", Owner: "os", Size: 5_120_000, ProjectID: website, Added: demo.Day(today, -1)},
		{Name: "API Documentation.md", Owner: "mb", Size: 512_000, ProjectID: website, Added: demo.Day(today, -8)},
	} {
		if _, err := s.repo.Create(workspace, d); err != nil {
			return err
		}
	}
	return nil
}
