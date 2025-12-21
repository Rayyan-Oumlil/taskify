package main

import (
	"log"
	"taskapp/internal/user"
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
		CREATE TABLE IF NOT EXISTS users (
			id SERIAL PRIMARY KEY,
			username VARCHAR(100) NOT NULL UNIQUE,
			name VARCHAR(255),
			email VARCHAR(255) NOT NULL UNIQUE,
			password_hash VARCHAR(255) NOT NULL,
			image_url TEXT,
			working_hours_start VARCHAR(10),
			working_hours_end VARCHAR(10),
			working_hours_timezone VARCHAR(50) DEFAULT 'UTC',
			team VARCHAR(50),
			created_at TIMESTAMP NOT NULL DEFAULT NOW()
		);
		
		-- Add new columns if they don't exist (for existing databases)
		DO $$ 
		BEGIN
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='name') THEN
				ALTER TABLE users ADD COLUMN name VARCHAR(255);
			END IF;
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='image_url') THEN
				ALTER TABLE users ADD COLUMN image_url TEXT;
			END IF;
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='working_hours_start') THEN
				ALTER TABLE users ADD COLUMN working_hours_start VARCHAR(10);
			END IF;
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='working_hours_end') THEN
				ALTER TABLE users ADD COLUMN working_hours_end VARCHAR(10);
			END IF;
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='working_hours_timezone') THEN
				ALTER TABLE users ADD COLUMN working_hours_timezone VARCHAR(50) DEFAULT 'UTC';
			END IF;
			IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='team') THEN
				ALTER TABLE users ADD COLUMN team VARCHAR(50);
			END IF;
		END $$;
	`
	if err := database.Migrate(createTableSQL); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize service
	repo := user.NewRepository()
	service := user.NewService(repo)
	handler := user.NewHandler(service)

	// Setup router
	router := gin.Default()
	handler.SetupRoutes(router)

	log.Printf("User Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

