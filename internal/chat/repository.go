package chat

import (
	"database/sql"
	"errors"
	"time"

	"taskapp/pkg/database"
	"taskapp/pkg/demo"
)

type Repository struct{}

func NewRepository() *Repository { return &Repository{} }

// List returns the workspace's chats, most recently used first, with their messages.
func (r *Repository) List(workspace string) ([]Chat, error) {
	rows, err := database.DB.Query(`SELECT id, name, person, unread FROM chats WHERE workspace = $1 ORDER BY updated_at DESC, id`, workspace)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	chats := []Chat{}
	index := map[int]int{}
	for rows.Next() {
		c := Chat{Messages: []Message{}}
		if err := rows.Scan(&c.ID, &c.Name, &c.Person, &c.Unread); err != nil {
			return nil, err
		}
		index[c.ID] = len(chats)
		chats = append(chats, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	messages, err := database.DB.Query(`SELECT m.chat_id, m.id, m.sender, m.content, m.attachment, m.created_at
		FROM messages m JOIN chats c ON c.id = m.chat_id WHERE c.workspace = $1 ORDER BY m.created_at, m.id`, workspace)
	if err != nil {
		return nil, err
	}
	defer messages.Close()
	for messages.Next() {
		var chatID int
		var m Message
		if err := messages.Scan(&chatID, &m.ID, &m.Sender, &m.Content, &m.Attachment, &m.CreatedAt); err != nil {
			return nil, err
		}
		if i, ok := index[chatID]; ok {
			chats[i].Messages = append(chats[i].Messages, m)
		}
	}
	return chats, messages.Err()
}

func (r *Repository) Count(workspace string) (n int, err error) {
	err = database.DB.QueryRow(`SELECT COUNT(*) FROM chats WHERE workspace = $1`, workspace).Scan(&n)
	return n, err
}

// Reopen moves the chat with a person to the top. It reports whether one existed.
func (r *Repository) Reopen(workspace, person string) (int, bool, error) {
	var id int
	err := database.DB.QueryRow(`UPDATE chats SET updated_at = NOW(), unread = 0
		WHERE id = (SELECT id FROM chats WHERE workspace = $1 AND person = $2 LIMIT 1) RETURNING id`, workspace, person).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, false, nil
	}
	return id, err == nil, err
}

func (r *Repository) Create(workspace string, c Chat, ago time.Duration) (int, error) {
	var id int
	err := database.DB.QueryRow(`INSERT INTO chats (workspace, name, person, unread, created_by, updated_at)
		VALUES ($1, $2, $3, $4, 0, NOW() - make_interval(mins => $5)) RETURNING id`,
		workspace, c.Name, c.Person, c.Unread, int(ago.Minutes())).Scan(&id)
	return id, err
}

func (r *Repository) MarkRead(workspace string, id int) error {
	return found(database.DB.Exec(`UPDATE chats SET unread = 0 WHERE id = $1 AND workspace = $2`, id, workspace))
}

// CountMessages also checks that the chat belongs to the workspace.
func (r *Repository) CountMessages(workspace string, chatID int) (int, error) {
	var n int
	err := database.DB.QueryRow(`SELECT (SELECT COUNT(*) FROM messages WHERE chat_id = c.id)
		FROM chats c WHERE c.id = $1 AND c.workspace = $2`, chatID, workspace).Scan(&n)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, demo.ErrNotFound
	}
	return n, err
}

// AddMessage must only be called after CountMessages has confirmed ownership.
func (r *Repository) AddMessage(chatID int, m Message, ago time.Duration) error {
	_, err := database.DB.Exec(`INSERT INTO messages (chat_id, sender, content, attachment, user_id, created_at)
		VALUES ($1, $2, $3, $4, 0, NOW() - make_interval(mins => $5))`, chatID, m.Sender, m.Content, m.Attachment, int(ago.Minutes()))
	return err
}

func (r *Repository) Touch(chatID int) error {
	_, err := database.DB.Exec(`UPDATE chats SET updated_at = NOW() WHERE id = $1`, chatID)
	return err
}

// DeleteExpired removes abandoned demo workspaces; messages go with their chat.
func (r *Repository) DeleteExpired() error {
	_, err := database.DB.Exec(`DELETE FROM chats WHERE workspace <> '' AND created_at < NOW() - INTERVAL '` + demo.Retention + `'`)
	return err
}

func found(result sql.Result, err error) error {
	if err != nil {
		return err
	}
	n, err := result.RowsAffected()
	if err == nil && n == 0 {
		return demo.ErrNotFound
	}
	return err
}
