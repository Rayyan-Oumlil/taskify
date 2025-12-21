package main

import (
	"log"
	"taskapp/internal/document"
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
		CREATE TABLE IF NOT EXISTS documents (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			type VARCHAR(50) NOT NULL,
			size BIGINT NOT NULL,
			owner_id INTEGER NOT NULL,
			folder VARCHAR(255),
			tags JSONB DEFAULT '[]'::jsonb,
			is_starred BOOLEAN NOT NULL DEFAULT FALSE,
			thumbnail VARCHAR(500),
			description TEXT,
			created_at TIMESTAMP NOT NULL DEFAULT NOW(),
			modified_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
	`
	if err := database.Migrate(createTableSQL); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize service
	repo := document.NewRepository()
	service := document.NewService(repo)
	handler := document.NewHandler(service)

	// Setup router
	router := gin.Default()
	handler.SetupRoutes(router)

	log.Printf("Document Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

