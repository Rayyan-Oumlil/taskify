package task

import "taskapp/pkg/demo"

const maxTasks, maxNotes = 200, 100

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Task, error) { return s.repo.List(workspace) }

func (s *Service) Notes(workspace string) ([]Note, error) { return s.repo.ListNotes(workspace) }

func (s *Service) Create(workspace string, t Task) (Task, error) {
	t, err := validate(t)
	if err != nil {
		return Task{}, err
	}
	if err := s.room("tasks", workspace, maxTasks); err != nil {
		return Task{}, err
	}
	t.Status, t.CompletedOn = "pending", ""
	return s.repo.Create(workspace, t)
}

func (s *Service) Update(workspace string, id int, req UpdateTaskRequest) error {
	t, err := s.repo.Get(workspace, id)
	if err != nil {
		return err
	}
	if t, err = apply(t, req); err != nil {
		return err
	}
	return s.repo.Update(workspace, t)
}

// apply returns the task with the requested changes, checked.
func apply(t Task, req UpdateTaskRequest) (Task, error) {
	set(&t.Title, req.Title)
	set(&t.Description, req.Description)
	set(&t.Assignee, req.Assignee)
	set(&t.ProjectID, req.ProjectID)
	set(&t.Due, req.Due)
	if req.Status != nil && *req.Status != t.Status {
		switch *req.Status {
		case "pending", "in-progress":
			t.CompletedOn = ""
		case "completed":
			if _, err := demo.Date("today", req.Today); err != nil {
				return Task{}, err
			}
			t.CompletedOn = req.Today
		default:
			return Task{}, demo.Invalid("unknown status")
		}
		t.Status = *req.Status
	}
	return validate(t)
}

func set[T any](field *T, value *T) {
	if value != nil {
		*field = *value
	}
}

func (s *Service) Delete(workspace string, id int) error { return s.repo.Delete(workspace, id) }

func (s *Service) CreateNote(workspace string, n Note) (Note, error) {
	var err error
	if n.Title, err = demo.Text("title", n.Title, 80, true); err != nil {
		return Note{}, err
	}
	if n.Body, err = demo.Text("body", n.Body, 500, false); err != nil {
		return Note{}, err
	}
	if err := s.room("notes", workspace, maxNotes); err != nil {
		return Note{}, err
	}
	return s.repo.CreateNote(workspace, n)
}

func (s *Service) SetNoteDone(workspace string, id int, done bool) error {
	return s.repo.SetNoteDone(workspace, id, done)
}

func (s *Service) DeleteNote(workspace string, id int) error { return s.repo.DeleteNote(workspace, id) }

// DeleteProject removes every task of a project.
func (s *Service) DeleteProject(workspace string, projectID int) error {
	return s.repo.DeleteProject(workspace, projectID)
}

func (s *Service) room(table, workspace string, max int) error {
	n, err := s.repo.Count(table, workspace)
	if err == nil && n >= max {
		return demo.ErrLimit
	}
	return err
}

func validate(t Task) (Task, error) {
	var err error
	if t.Title, err = demo.Text("title", t.Title, 120, true); err != nil {
		return t, err
	}
	if t.Description, err = demo.Text("description", t.Description, 1000, false); err != nil {
		return t, err
	}
	if t.Assignee, err = demo.Text("assignee", t.Assignee, 16, true); err != nil {
		return t, err
	}
	if t.ProjectID < 1 {
		return t, demo.Invalid("project is required")
	}
	_, err = demo.Date("due", t.Due)
	return t, err
}
