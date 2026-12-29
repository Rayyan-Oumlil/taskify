package project

import (
	"regexp"

	"taskapp/pkg/demo"
)

const maxProjects = 30

var colorPattern = regexp.MustCompile(`^#[0-9A-Fa-f]{6}$`)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Project, error) { return s.repo.List(workspace) }

func (s *Service) Create(workspace string, p Project) (Project, error) {
	var err error
	if p.Name, err = demo.Text("name", p.Name, 60, true); err != nil {
		return Project{}, err
	}
	if !colorPattern.MatchString(p.Color) {
		return Project{}, demo.Invalid("color must look like #60A5FA")
	}
	existing, err := s.repo.List(workspace)
	if err != nil {
		return Project{}, err
	}
	if len(existing) >= maxProjects {
		return Project{}, demo.ErrLimit
	}
	return s.repo.Create(workspace, p)
}

// Rename changes a project's name.
func (s *Service) Rename(workspace string, id int, name string) error {
	name, err := demo.Text("name", name, 60, true)
	if err != nil {
		return err
	}
	return s.repo.Rename(workspace, id, name)
}

// Delete removes a project. The gateway removes its tasks and documents first.
func (s *Service) Delete(workspace string, id int) error { return s.repo.Delete(workspace, id) }

// Seed creates the sample projects and returns their ids, in a fixed order.
func (s *Service) Seed(workspace string) ([]int, error) {
	if err := s.repo.DeleteExpired(); err != nil {
		return nil, err
	}
	var ids []int
	for _, p := range []Project{
		{Name: "Event Planning", Color: "#F472B6"},
		{Name: "Breakfast Plan", Color: "#4ADE80"},
		{Name: "Website Redesign", Color: "#60A5FA"},
	} {
		created, err := s.repo.Create(workspace, p)
		if err != nil {
			return nil, err
		}
		ids = append(ids, created.ID)
	}
	return ids, nil
}
