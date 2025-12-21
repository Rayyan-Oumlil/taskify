package project

// Service handles business logic for projects
type Service struct {
	repo *Repository
}

// NewService creates a new project service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateProject creates a new project
func (s *Service) CreateProject(req *CreateProjectRequest) (*Project, error) {
	project := &Project{
		Name:   req.Name,
		Color:  req.Color,
		UserID: req.UserID,
	}

	err := s.repo.Create(project)
	if err != nil {
		return nil, err
	}

	return project, nil
}

// GetProject retrieves a project by ID
func (s *Service) GetProject(id int) (*Project, error) {
	return s.repo.GetByID(id)
}

// GetAllProjects retrieves all projects
func (s *Service) GetAllProjects() ([]*Project, error) {
	return s.repo.GetAll()
}

// GetProjectsByUser retrieves all projects for a user
func (s *Service) GetProjectsByUser(userID int) ([]*Project, error) {
	return s.repo.GetByUserID(userID)
}

// UpdateProject updates an existing project
func (s *Service) UpdateProject(id int, req *UpdateProjectRequest) (*Project, error) {
	project := &Project{
		Name:  req.Name,
		Color: req.Color,
	}

	err := s.repo.Update(id, project)
	if err != nil {
		return nil, err
	}

	// Fetch updated project
	return s.repo.GetByID(id)
}

// DeleteProject removes a project
func (s *Service) DeleteProject(id int) error {
	return s.repo.Delete(id)
}

