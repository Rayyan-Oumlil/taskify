package chat

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) CreateChat(req *CreateChatRequest) (*Chat, error) {
	chatType := req.Type
	if chatType == "" {
		chatType = "group"
	}

	chat := &Chat{
		Name:      req.Name,
		Type:      chatType,
		CreatedBy: req.CreatedBy,
	}

	err := s.repo.Create(chat)
	if err != nil {
		return nil, err
	}

	// Add creator as participant
	err = s.repo.AddParticipant(chat.ID, req.CreatedBy)
	if err != nil {
		return nil, err
	}

	return chat, nil
}

func (s *Service) GetChat(id int) (*Chat, error) {
	return s.repo.GetByID(id)
}

func (s *Service) GetAllChats() ([]*Chat, error) {
	return s.repo.GetAll()
}

func (s *Service) GetChatsByUser(userID int) ([]*Chat, error) {
	return s.repo.GetByUser(userID)
}

func (s *Service) CreateMessage(req *CreateMessageRequest) (*Message, error) {
	message := &Message{
		ChatID:  req.ChatID,
		UserID:  req.UserID,
		Content: req.Content,
	}

	err := s.repo.CreateMessage(message)
	if err != nil {
		return nil, err
	}

	return message, nil
}

func (s *Service) GetMessages(chatID int) ([]*Message, error) {
	return s.repo.GetMessages(chatID)
}

func (s *Service) AddParticipant(chatID int, userID int) error {
	return s.repo.AddParticipant(chatID, userID)
}

func (s *Service) GetParticipants(chatID int) ([]*ChatParticipant, error) {
	return s.repo.GetParticipants(chatID)
}

func (s *Service) DeleteChat(id int) error {
	return s.repo.Delete(id)
}

