package chat

import (
	"database/sql"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for chats
type Repository struct{}

// NewRepository creates a new chat repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new chat in the database
func (r *Repository) Create(chat *Chat) error {
	query := `INSERT INTO chats (name, type, created_by, created_at, updated_at) 
			  VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, created_at, updated_at`
	
	err := database.DB.QueryRow(query, chat.Name, chat.Type, chat.CreatedBy).Scan(
		&chat.ID, &chat.CreatedAt, &chat.UpdatedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a chat by ID
func (r *Repository) GetByID(id int) (*Chat, error) {
	chat := &Chat{}
	query := `SELECT id, name, type, created_by, created_at, updated_at 
			  FROM chats WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&chat.ID, &chat.Name, &chat.Type, &chat.CreatedBy, &chat.CreatedAt, &chat.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("chat not found")
		}
		return nil, err
	}
	return chat, nil
}

// GetAll retrieves all chats
func (r *Repository) GetAll() ([]*Chat, error) {
	query := `SELECT id, name, type, created_by, created_at, updated_at 
			  FROM chats ORDER BY updated_at DESC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var chats []*Chat
	for rows.Next() {
		chat := &Chat{}
		err := rows.Scan(
			&chat.ID, &chat.Name, &chat.Type, &chat.CreatedBy, &chat.CreatedAt, &chat.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		chats = append(chats, chat)
	}

	return chats, nil
}

// GetByUser retrieves all chats for a user
func (r *Repository) GetByUser(userID int) ([]*Chat, error) {
	query := `SELECT DISTINCT c.id, c.name, c.type, c.created_by, c.created_at, c.updated_at 
			  FROM chats c 
			  LEFT JOIN chat_participants cp ON c.id = cp.chat_id 
			  WHERE c.created_by = $1 OR cp.user_id = $1 
			  ORDER BY c.updated_at DESC`
	
	rows, err := database.DB.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var chats []*Chat
	for rows.Next() {
		chat := &Chat{}
		err := rows.Scan(
			&chat.ID, &chat.Name, &chat.Type, &chat.CreatedBy, &chat.CreatedAt, &chat.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		chats = append(chats, chat)
	}

	return chats, nil
}

// CreateMessage creates a new message in a chat
func (r *Repository) CreateMessage(message *Message) error {
	query := `INSERT INTO messages (chat_id, user_id, content, created_at) 
			  VALUES ($1, $2, $3, NOW()) RETURNING id, created_at`
	
	err := database.DB.QueryRow(query, message.ChatID, message.UserID, message.Content).Scan(
		&message.ID, &message.CreatedAt,
	)
	if err != nil {
		return err
	}

	// Update chat updated_at
	_, err = database.DB.Exec("UPDATE chats SET updated_at = NOW() WHERE id = $1", message.ChatID)
	return err
}

// GetMessages retrieves all messages for a chat
func (r *Repository) GetMessages(chatID int) ([]*Message, error) {
	query := `SELECT id, chat_id, user_id, content, created_at 
			  FROM messages WHERE chat_id = $1 ORDER BY created_at ASC`
	
	rows, err := database.DB.Query(query, chatID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []*Message
	for rows.Next() {
		message := &Message{}
		err := rows.Scan(
			&message.ID, &message.ChatID, &message.UserID, &message.Content, &message.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		messages = append(messages, message)
	}

	return messages, nil
}

// AddParticipant adds a user to a chat
func (r *Repository) AddParticipant(chatID int, userID int) error {
	query := `INSERT INTO chat_participants (chat_id, user_id, joined_at) 
			  VALUES ($1, $2, NOW()) 
			  ON CONFLICT (chat_id, user_id) DO NOTHING`
	
	_, err := database.DB.Exec(query, chatID, userID)
	return err
}

// GetParticipants retrieves all participants of a chat
func (r *Repository) GetParticipants(chatID int) ([]*ChatParticipant, error) {
	query := `SELECT id, chat_id, user_id, joined_at 
			  FROM chat_participants WHERE chat_id = $1 ORDER BY joined_at ASC`
	
	rows, err := database.DB.Query(query, chatID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var participants []*ChatParticipant
	for rows.Next() {
		participant := &ChatParticipant{}
		err := rows.Scan(
			&participant.ID, &participant.ChatID, &participant.UserID, &participant.JoinedAt,
		)
		if err != nil {
			return nil, err
		}
		participants = append(participants, participant)
	}

	return participants, nil
}

// Delete removes a chat from the database
func (r *Repository) Delete(id int) error {
	query := `DELETE FROM chats WHERE id = $1`
	result, err := database.DB.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("chat not found")
	}

	return nil
}

