package task

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) CreateTask(req *CreateTaskRequest) (*Task, error) {
	task := &Task{
		Title:       req.Title,
		Description: req.Description,
		Status:      "pending",
		UserID:      req.UserID,
	}

	err := s.repo.Create(task)
	if err != nil {
		return nil, err
	}

	return task, nil
}

func (s *Service) GetTask(id int) (*Task, error) {
	return s.repo.GetByID(id)
}

func (s *Service) GetAllTasks() ([]*Task, error) {
	return s.repo.GetAll()
}

func (s *Service) UpdateTask(id int, req *UpdateTaskRequest) (*Task, error) {
	task := &Task{
		Title:       req.Title,
		Description: req.Description,
		Status:      req.Status,
	}

	err := s.repo.Update(id, task)
	if err != nil {
		return nil, err
	}

	// Fetch updated task
	return s.repo.GetByID(id)
}

func (s *Service) DeleteTask(id int) error {
	return s.repo.Delete(id)
}

