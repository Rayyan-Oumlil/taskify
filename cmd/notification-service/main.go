package main

import (
	"log"

	"taskapp/internal/notification"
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
		CREATE TABLE IF NOT EXISTS notifications (
			id SERIAL PRIMARY KEY,
			user_id INTEGER NOT NULL,
			message TEXT NOT NULL,
			task_id INTEGER,
			read BOOLEAN NOT NULL DEFAULT FALSE,
			created_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		ALTER TABLE notifications ADD COLUMN IF NOT EXISTS workspace VARCHAR(32) NOT NULL DEFAULT '';
		ALTER TABLE notifications ADD COLUMN IF NOT EXISTS actor VARCHAR(16) NOT NULL DEFAULT '';
		CREATE INDEX IF NOT EXISTS notifications_workspace ON notifications (workspace);
	`
	if err := database.Migrate(migrations); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	router := gin.Default()
	notification.NewHandler(notification.NewService(notification.NewRepository())).SetupRoutes(router)

	log.Printf("Notification Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
