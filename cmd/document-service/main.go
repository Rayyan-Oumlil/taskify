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

	if err := database.Connect(cfg.GetDSN()); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	migrations := `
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
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS workspace VARCHAR(32) NOT NULL DEFAULT '';
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS owner VARCHAR(16) NOT NULL DEFAULT '';
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS project_id INTEGER NOT NULL DEFAULT 0;
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS added_on DATE;
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS contents BYTEA;
		ALTER TABLE documents ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
		CREATE INDEX IF NOT EXISTS documents_workspace ON documents (workspace);
	`
	if err := database.Migrate(migrations); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	router := gin.Default()
	document.NewHandler(document.NewService(document.NewRepository())).SetupRoutes(router)

	log.Printf("Document Service starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
