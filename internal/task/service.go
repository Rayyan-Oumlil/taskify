package task

// Service handles business logic for tasks
type Service struct {
	repo *Repository
}

// NewService creates a new task service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateTask creates a new task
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

// GetTask retrieves a task by ID
func (s *Service) GetTask(id int) (*Task, error) {
	return s.repo.GetByID(id)
}

// GetAllTasks retrieves all tasks
func (s *Service) GetAllTasks() ([]*Task, error) {
	return s.repo.GetAll()
}

// UpdateTask updates an existing task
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

// DeleteTask removes a task
func (s *Service) DeleteTask(id int) error {
	return s.repo.Delete(id)
}

