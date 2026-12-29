package main

import (
	"log"

	"taskapp/internal/chat"
	"taskapp/pkg/config"
	"taskapp/pkg/database"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.LoadConfig()

	if err := database.Connect(cfg.GetDSN()); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	migrations := `
		CREATE TABLE IF NOT EXISTS chats (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			type VARCHAR(50) NOT NULL DEFAULT 'group',
			created_by INTEGER NOT NULL,
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		CREATE TABLE IF NOT EXISTS messages (
			id SERIAL PRIMARY KEY,
			chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
			user_id INTEGER NOT NULL,
			content TEXT NOT NULL,
			created_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		ALTER TABLE chats ADD COLUMN IF NOT EXISTS workspace VARCHAR(32) NOT NULL DEFAULT '';
		ALTER TABLE chats ADD COLUMN IF NOT EXISTS person VARCHAR(16) NOT NULL DEFAULT '';
		ALTER TABLE chats ADD COLUMN IF NOT EXISTS unread INTEGER NOT NULL DEFAULT 0;
		ALTER TABLE messages ADD COLUMN IF NOT EXISTS sender VARCHAR(16) NOT NULL DEFAULT '';
		ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment VARCHAR(255) NOT NULL DEFAULT '';
		CREATE INDEX IF NOT EXISTS chats_workspace ON chats (workspace);
		CREATE INDEX IF NOT EXISTS messages_chat ON messages (chat_id);
	`
	if err := database.Migrate(migrations); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	router := gin.Default()
	chat.NewHandler(chat.NewService(chat.NewRepository())).SetupRoutes(router)

	log.Printf("Chat Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
