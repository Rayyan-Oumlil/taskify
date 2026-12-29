package main

import (
	"log"

	"taskapp/internal/project"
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
		CREATE TABLE IF NOT EXISTS projects (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			color VARCHAR(50) NOT NULL DEFAULT 'bg-blue-200',
			user_id INTEGER NOT NULL,
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS workspace VARCHAR(32) NOT NULL DEFAULT '';
		CREATE INDEX IF NOT EXISTS projects_workspace ON projects (workspace);
	`
	if err := database.Migrate(migrations); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	router := gin.Default()
	project.NewHandler(project.NewService(project.NewRepository())).SetupRoutes(router)

	log.Printf("Project Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
