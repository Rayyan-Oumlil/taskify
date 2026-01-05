package notification

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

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

func (s *Service) GetNotificationsByUser(userID int) ([]*Notification, error) {
	return s.repo.GetByUserID(userID)
}

func (s *Service) GetNotification(id int) (*Notification, error) {
	return s.repo.GetByID(id)
}

