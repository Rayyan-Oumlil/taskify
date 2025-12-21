package main

import (
	"log"
	"taskapp/internal/team"
	"taskapp/pkg/config"
	"taskapp/pkg/database"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.LoadConfig()

	// Connect to database
	if err := database.Connect(cfg.GetDSN()); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	// Run migrations
	createTableSQL := `
		CREATE TABLE IF NOT EXISTS teams (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL UNIQUE,
			color VARCHAR(100) NOT NULL DEFAULT 'bg-blue-100',
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMP NOT NULL DEFAULT NOW()
		);

		CREATE TABLE IF NOT EXISTS team_members (
			id SERIAL PRIMARY KEY,
			team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
			user_id INTEGER NOT NULL,
			role VARCHAR(50) NOT NULL DEFAULT 'member',
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			UNIQUE(team_id, user_id)
		);
	`
	if err := database.Migrate(createTableSQL); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize service
	repo := team.NewRepository()
	service := team.NewService(repo)
	handler := team.NewHandler(service)

	// Setup router
	router := gin.Default()
	handler.SetupRoutes(router)

	log.Printf("Team Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

