package main

import (
	"log"

	"taskapp/internal/task"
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
		CREATE TABLE IF NOT EXISTS tasks (
			id SERIAL PRIMARY KEY,
			title VARCHAR(255) NOT NULL,
			description TEXT,
			status VARCHAR(50) NOT NULL DEFAULT 'pending',
			user_id INTEGER NOT NULL,
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS workspace VARCHAR(32) NOT NULL DEFAULT '';
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assignee VARCHAR(16) NOT NULL DEFAULT '';
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS project_id INTEGER NOT NULL DEFAULT 0;
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due DATE;
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_on DATE;
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority VARCHAR(8) NOT NULL DEFAULT 'medium';
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS checklist JSONB NOT NULL DEFAULT '[]';
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS comments JSONB NOT NULL DEFAULT '[]';
		ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
		CREATE INDEX IF NOT EXISTS tasks_workspace ON tasks (workspace);

		CREATE TABLE IF NOT EXISTS notes (
			id SERIAL PRIMARY KEY,
			workspace VARCHAR(32) NOT NULL,
			title VARCHAR(255) NOT NULL,
			body TEXT NOT NULL DEFAULT '',
			done BOOLEAN NOT NULL DEFAULT FALSE,
			created_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		CREATE INDEX IF NOT EXISTS notes_workspace ON notes (workspace);
	`
	if err := database.Migrate(migrations); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	router := gin.Default()
	task.NewHandler(task.NewService(task.NewRepository())).SetupRoutes(router)

	log.Printf("Task Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
