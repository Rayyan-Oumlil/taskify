package main

import (
	"log"
	"os"

	"taskapp/internal/gateway"
	"taskapp/pkg/config"
)

func main() {
	cfg := config.LoadConfig()

	secret := os.Getenv("DEMO_TOKEN_SECRET")
	if len(secret) < 32 {
		log.Fatal("DEMO_TOKEN_SECRET must be set to at least 32 characters")
	}
	router, err := gateway.SetupRouter(cfg, []byte(secret))
	if err != nil {
		log.Fatalf("Failed to set up router: %v", err)
	}

	log.Printf("API Gateway starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
