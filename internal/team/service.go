package team

// Service handles business logic for teams
type Service struct {
	repo *Repository
}

// NewService creates a new team service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateTeam creates a new team
func (s *Service) CreateTeam(req *CreateTeamRequest) (*Team, error) {
	team := &Team{
		Name:  req.Name,
		Color: req.Color,
	}

	err := s.repo.Create(team)
	if err != nil {
		return nil, err
	}

	return team, nil
}

// GetTeam retrieves a team by ID
func (s *Service) GetTeam(id int) (*Team, error) {
	return s.repo.GetByID(id)
}

// GetAllTeams retrieves all teams
func (s *Service) GetAllTeams() ([]*Team, error) {
	return s.repo.GetAll()
}

// UpdateTeam updates an existing team
func (s *Service) UpdateTeam(id int, req *UpdateTeamRequest) (*Team, error) {
	team := &Team{
		Name:  req.Name,
		Color: req.Color,
	}

	err := s.repo.Update(id, team)
	if err != nil {
		return nil, err
	}

	// Fetch updated team
	return s.repo.GetByID(id)
}

// DeleteTeam removes a team
func (s *Service) DeleteTeam(id int) error {
	return s.repo.Delete(id)
}

// AddMember adds a user to a team
func (s *Service) AddMember(teamID int, req *AddMemberRequest) error {
	role := req.Role
	if role == "" {
		role = "member"
	}
	return s.repo.AddMember(teamID, req.UserID, role)
}

// GetMembers retrieves all members of a team
func (s *Service) GetMembers(teamID int) ([]*TeamMember, error) {
	return s.repo.GetMembers(teamID)
}

// RemoveMember removes a user from a team
func (s *Service) RemoveMember(teamID int, userID int) error {
	return s.repo.RemoveMember(teamID, userID)
}

