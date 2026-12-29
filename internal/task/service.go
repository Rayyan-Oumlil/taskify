package task

import (
	"time"

	"taskapp/pkg/demo"
)

const maxTasks, maxNotes, maxSteps, maxComments = 200, 100, 20, 50

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Task, error) { return s.repo.List(workspace) }

func (s *Service) Notes(workspace string) ([]Note, error) { return s.repo.ListNotes(workspace) }

func (s *Service) Create(workspace string, t Task) (Task, error) {
	t, err := validate(t)
	if err != nil {
		return Task{}, err
	}
	if err := room(s.repo.CountTasks, workspace, maxTasks); err != nil {
		return Task{}, err
	}
	t.Status, t.CompletedOn, t.Comments = "pending", "", []Comment{}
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
	set(&t.Priority, req.Priority)
	set(&t.Checklist, req.Checklist)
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

// Restore brings back a task deleted a moment ago.
func (s *Service) Restore(workspace string, id int) error {
	if err := room(s.repo.CountTasks, workspace, maxTasks); err != nil {
		return err
	}
	return s.repo.Restore(workspace, id)
}

func (s *Service) Comment(workspace string, id int, req CommentRequest) error {
	text, err := demo.Text("comment", req.Text, 500, true)
	if err != nil {
		return err
	}
	t, err := s.repo.Get(workspace, id)
	if err != nil {
		return err
	}
	if len(t.Comments) >= maxComments {
		return demo.ErrLimit
	}
	return s.repo.AddComment(workspace, id, Comment{Author: "me", Text: text, At: time.Now().UTC()})
}

func (s *Service) CreateNote(workspace string, n Note) (Note, error) {
	var err error
	if n.Title, err = demo.Text("title", n.Title, 80, true); err != nil {
		return Note{}, err
	}
	if n.Body, err = demo.Text("body", n.Body, 500, false); err != nil {
		return Note{}, err
	}
	if err := room(s.repo.CountNotes, workspace, maxNotes); err != nil {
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

func room(count func(string) (int, error), workspace string, max int) error {
	n, err := count(workspace)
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
	switch t.Priority {
	case "":
		t.Priority = "medium"
	case "low", "medium", "high":
	default:
		return t, demo.Invalid("unknown priority")
	}
	if t.Checklist, err = validateChecklist(t.Checklist); err != nil {
		return t, err
	}
	if t.ProjectID < 1 {
		return t, demo.Invalid("project is required")
	}
	_, err = demo.Date("due", t.Due)
	return t, err
}

func validateChecklist(steps []Step) ([]Step, error) {
	if len(steps) > maxSteps {
		return nil, demo.Invalid("checklist is too long")
	}
	checked := make([]Step, 0, len(steps))
	for _, step := range steps {
		text, err := demo.Text("checklist item", step.Text, 120, true)
		if err != nil {
			return nil, err
		}
		checked = append(checked, Step{Text: text, Done: step.Done})
	}
	return checked, nil
}
