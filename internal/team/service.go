package team

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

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

func (s *Service) GetTeam(id int) (*Team, error) {
	return s.repo.GetByID(id)
}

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

func (s *Service) DeleteTeam(id int) error {
	return s.repo.Delete(id)
}

func (s *Service) AddMember(teamID int, req *AddMemberRequest) error {
	role := req.Role
	if role == "" {
		role = "member"
	}
	return s.repo.AddMember(teamID, req.UserID, role)
}

func (s *Service) GetMembers(teamID int) ([]*TeamMember, error) {
	return s.repo.GetMembers(teamID)
}

func (s *Service) RemoveMember(teamID int, userID int) error {
	return s.repo.RemoveMember(teamID, userID)
}

