package notification

// Service handles business logic for notifications
type Service struct {
	repo *Repository
}

// NewService creates a new notification service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateNotification creates a new notification
func (s *Service) CreateNotification(req *CreateNotificationRequest) (*Notification, error) {
	notification := &Notification{
		UserID:  req.UserID,
		Message: req.Message,
		TaskID:  req.TaskID,
		Read:    false,
	}

	err := s.repo.Create(notification)
	if err != nil {
		return nil, err
	}

	return notification, nil
}

// GetNotificationsByUser retrieves all notifications for a user
func (s *Service) GetNotificationsByUser(userID int) ([]*Notification, error) {
	return s.repo.GetByUserID(userID)
}

// GetNotification retrieves a notification by ID
func (s *Service) GetNotification(id int) (*Notification, error) {
	return s.repo.GetByID(id)
}

