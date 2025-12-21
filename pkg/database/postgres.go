package database

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/lib/pq"
)

// DB is the database connection pool
var DB *sql.DB

// Connect establishes a connection to PostgreSQL database
func Connect(dsn string) error {
	var err error
	DB, err = sql.Open("postgres", dsn)
	if err != nil {
		return fmt.Errorf("failed to open database: %w", err)
	}

	if err = DB.Ping(); err != nil {
		return fmt.Errorf("failed to ping database: %w", err)
	}

	log.Println("Successfully connected to database")
	return nil
}

// Close closes the database connection
func Close() error {
	if DB != nil {
		return DB.Close()
	}
	return nil
}

// Migrate runs database migrations
func Migrate(createTableSQL string) error {
	if DB == nil {
		return fmt.Errorf("database connection not established")
	}

	_, err := DB.Exec(createTableSQL)
	if err != nil {
		return fmt.Errorf("failed to run migration: %w", err)
	}

	log.Println("Migration completed successfully")
	return nil
}

