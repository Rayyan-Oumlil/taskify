package main

import (
	"log"
	"taskapp/internal/gateway"
	"taskapp/pkg/config"
)

func main() {
	cfg := config.LoadConfig()

	// Setup router
	router := gateway.SetupRouter(cfg)

	log.Printf("API Gateway starting on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

