package notification

import (
	"time"

	"taskapp/pkg/demo"
)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Notification, error) { return s.repo.List(workspace) }

func (s *Service) Create(workspace, message string) (Notification, error) {
	message, err := demo.Text("message", message, 300, true)
	if err != nil {
		return Notification{}, err
	}
	return s.repo.Create(workspace, Notification{Actor: "me", Message: message}, 0)
}

// Seed adds some recent history.
func (s *Service) Seed(workspace string) error {
	if err := s.repo.DeleteExpired(); err != nil {
		return err
	}
	for _, item := range []struct {
		actor, message string
		ago            time.Duration
	}{
		{"zj", "added a file to Website Redesign", 25 * time.Hour},
		{"lg", "completed “Return the package”", time.Hour},
		{"ar", "moved “Fix icons on dark backgrounds” to In Progress", 10 * time.Minute},
	} {
		if _, err := s.repo.Create(workspace, Notification{Actor: item.actor, Message: item.message}, item.ago); err != nil {
			return err
		}
	}
	return nil
}
