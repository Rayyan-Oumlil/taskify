package chat

// Service handles business logic for chats
type Service struct {
	repo *Repository
}

// NewService creates a new chat service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateChat creates a new chat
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

// GetChat retrieves a chat by ID
func (s *Service) GetChat(id int) (*Chat, error) {
	return s.repo.GetByID(id)
}

// GetAllChats retrieves all chats
func (s *Service) GetAllChats() ([]*Chat, error) {
	return s.repo.GetAll()
}

// GetChatsByUser retrieves all chats for a user
func (s *Service) GetChatsByUser(userID int) ([]*Chat, error) {
	return s.repo.GetByUser(userID)
}

// CreateMessage creates a new message in a chat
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

// GetMessages retrieves all messages for a chat
func (s *Service) GetMessages(chatID int) ([]*Message, error) {
	return s.repo.GetMessages(chatID)
}

// AddParticipant adds a user to a chat
func (s *Service) AddParticipant(chatID int, userID int) error {
	return s.repo.AddParticipant(chatID, userID)
}

// GetParticipants retrieves all participants of a chat
func (s *Service) GetParticipants(chatID int) ([]*ChatParticipant, error) {
	return s.repo.GetParticipants(chatID)
}

// DeleteChat removes a chat
func (s *Service) DeleteChat(id int) error {
	return s.repo.Delete(id)
}

