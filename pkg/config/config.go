package config

import (
	"fmt"
	"os"
)

// Config holds all configuration for the application
type Config struct {
	Port                   string
	DBHost                 string
	DBPort                 string
	DBUser                 string
	DBPassword             string
	DBName                 string
	TaskServiceURL         string
	UserServiceURL         string
	NotificationServiceURL string
	ProjectServiceURL      string
	TeamServiceURL         string
	DocumentServiceURL     string
	ChatServiceURL         string
}

// LoadConfig loads configuration from environment variables
func LoadConfig() *Config {
	return &Config{
		Port:                   getEnv("PORT", "8080"),
		DBHost:                 getEnv("DB_HOST", "localhost"),
		DBPort:                 getEnv("DB_PORT", "5432"),
		DBUser:                 getEnv("DB_USER", "postgres"),
		DBPassword:             getEnv("DB_PASSWORD", "postgres"),
		DBName:                 getEnv("DB_NAME", "taskapp"),
		TaskServiceURL:         getEnv("TASK_SERVICE_URL", "http://localhost:8081"),
		UserServiceURL:         getEnv("USER_SERVICE_URL", "http://localhost:8082"),
		NotificationServiceURL: getEnv("NOTIFICATION_SERVICE_URL", "http://localhost:8083"),
		ProjectServiceURL:      getEnv("PROJECT_SERVICE_URL", "http://localhost:8084"),
		TeamServiceURL:         getEnv("TEAM_SERVICE_URL", "http://localhost:8085"),
		DocumentServiceURL:     getEnv("DOCUMENT_SERVICE_URL", "http://localhost:8086"),
		ChatServiceURL:         getEnv("CHAT_SERVICE_URL", "http://localhost:8087"),
	}
}

// GetDSN returns the database connection string
func (c *Config) GetDSN() string {
	return fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		c.DBHost, c.DBPort, c.DBUser, c.DBPassword, c.DBName)
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
