package user

import (
	"errors"
	"golang.org/x/crypto/bcrypt"
)

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) Register(req *CreateUserRequest) (*User, error) {
	// Check if user already exists
	_, err := s.repo.GetByEmail(req.Email)
	if err == nil {
		return nil, errors.New("user with this email already exists")
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &User{
		Username:             req.Username,
		Name:                 req.Name,
		Email:                req.Email,
		Password:             string(hashedPassword),
		ImageURL:             req.ImageURL,
		WorkingHoursStart:    req.WorkingHoursStart,
		WorkingHoursEnd:      req.WorkingHoursEnd,
		WorkingHoursTimezone: req.WorkingHoursTimezone,
		Team:                 req.Team,
	}

	// If name is not provided, use username as name
	if user.Name == "" {
		user.Name = user.Username
	}

	err = s.repo.Create(user)
	if err != nil {
		return nil, err
	}

	// Clear password before returning
	user.Password = ""
	return user, nil
}

// Login authenticates a user
func (s *Service) Login(req *LoginRequest) (*User, error) {
	user, err := s.repo.GetByEmail(req.Email)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Compare password
	err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password))
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Clear password before returning
	user.Password = ""
	return user, nil
}

func (s *Service) GetUser(id int) (*User, error) {
	return s.repo.GetByID(id)
}

func (s *Service) GetAllUsers() ([]*User, error) {
	return s.repo.GetAll()
}
