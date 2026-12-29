package chat

import (
	"time"

	"taskapp/pkg/demo"
)

const maxChats, maxMessages = 30, 200

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) List(workspace string) ([]Chat, error) { return s.repo.List(workspace) }

// Open returns the chat with a person, creating it if needed.
func (s *Service) Open(workspace string, c Chat) (int, error) {
	name, err := demo.Text("name", c.Name, 60, true)
	if err != nil {
		return 0, err
	}
	person, err := demo.Text("person", c.Person, 16, true)
	if err != nil {
		return 0, err
	}
	if id, ok, err := s.repo.Reopen(workspace, person); err != nil || ok {
		return id, err
	}
	n, err := s.repo.Count(workspace)
	if err != nil {
		return 0, err
	}
	if n >= maxChats {
		return 0, demo.ErrLimit
	}
	return s.repo.Create(workspace, Chat{Name: name, Person: person}, 0)
}

func (s *Service) MarkRead(workspace string, id int) error { return s.repo.MarkRead(workspace, id) }

func (s *Service) Send(workspace string, chatID int, content string) error {
	content, err := demo.Text("message", content, 1000, true)
	if err != nil {
		return err
	}
	n, err := s.repo.CountMessages(workspace, chatID)
	if err != nil {
		return err
	}
	if n >= maxMessages {
		return demo.ErrLimit
	}
	if err := s.repo.AddMessage(chatID, Message{Sender: "me", Content: content}, 0); err != nil {
		return err
	}
	return s.repo.Touch(chatID)
}

// Seed adds the sample conversations.
func (s *Service) Seed(workspace string) error {
	if err := s.repo.DeleteExpired(); err != nil {
		return err
	}
	type line struct {
		sender, content, attachment string
		ago                         time.Duration
	}
	for _, sample := range []struct {
		chat  Chat
		ago   time.Duration
		lines []line
	}{
		{Chat{Name: "Development Team"}, time.Minute, []line{
			{"ar", "Icons on dark mode are almost there.", "", 14 * time.Minute},
			{"zj", "Great, landing page next. Here is the draft.", "landing-draft.fig · 2.1 MB", 6 * time.Minute},
			{"me", "Ship it on Friday?", "", 2 * time.Minute},
		}},
		{Chat{Name: "Lily Grace", Person: "lg", Unread: 2}, 30 * time.Minute, []line{
			{"lg", "I called the venue.", "", 31 * time.Minute},
			{"lg", "The venue is booked", "", 30 * time.Minute},
		}},
		{Chat{Name: "Zoe Jane", Person: "zj"}, 26 * time.Hour, []line{{"zj", "New mockups are up", "", 26 * time.Hour}}},
	} {
		id, err := s.repo.Create(workspace, sample.chat, sample.ago)
		if err != nil {
			return err
		}
		for _, l := range sample.lines {
			if err := s.repo.AddMessage(id, Message{Sender: l.sender, Content: l.content, Attachment: l.attachment}, l.ago); err != nil {
				return err
			}
		}
	}
	return nil
}
