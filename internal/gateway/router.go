package gateway

import (
	"taskapp/pkg/config"

	"github.com/gin-gonic/gin"
)

// SetupRouter sets up all routes for the API Gateway
func SetupRouter(cfg *config.Config) *gin.Engine {
	router := gin.Default()
	
	// Disable automatic redirects to prevent CORS preflight issues
	router.RedirectTrailingSlash = false
	router.RedirectFixedPath = false
	
	// CORS middleware
	router.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})
	
	handler := NewHandler(cfg)

	// Health check
	router.GET("/health", handler.HealthCheck)

	// Task service routes
	taskRoutes := router.Group("/tasks")
	{
		// Handle exact /tasks path
		taskRoutes.Any("", handler.ProxyRequest(cfg.TaskServiceURL))
		// Handle /tasks/* paths
		taskRoutes.Any("/*path", handler.ProxyRequest(cfg.TaskServiceURL))
	}

	// User service routes
	userRoutes := router.Group("/users")
	{
		// Handle exact /users path
		userRoutes.Any("", handler.ProxyRequest(cfg.UserServiceURL))
		// Handle /users/* paths
		userRoutes.Any("/*path", handler.ProxyRequest(cfg.UserServiceURL))
	}

	// Notification service routes
	notificationRoutes := router.Group("/notifications")
	{
		// Handle exact /notifications path
		notificationRoutes.Any("", handler.ProxyRequest(cfg.NotificationServiceURL))
		// Handle /notifications/* paths
		notificationRoutes.Any("/*path", handler.ProxyRequest(cfg.NotificationServiceURL))
	}

	// Project service routes
	projectRoutes := router.Group("/projects")
	{
		projectRoutes.Any("", handler.ProxyRequest(cfg.ProjectServiceURL))
		projectRoutes.Any("/*path", handler.ProxyRequest(cfg.ProjectServiceURL))
	}

	// Team service routes
	teamRoutes := router.Group("/teams")
	{
		teamRoutes.Any("", handler.ProxyRequest(cfg.TeamServiceURL))
		teamRoutes.Any("/*path", handler.ProxyRequest(cfg.TeamServiceURL))
	}

	// Document service routes
	documentRoutes := router.Group("/documents")
	{
		documentRoutes.Any("", handler.ProxyRequest(cfg.DocumentServiceURL))
		documentRoutes.Any("/*path", handler.ProxyRequest(cfg.DocumentServiceURL))
	}

	// Chat service routes
	chatRoutes := router.Group("/chats")
	{
		chatRoutes.Any("", handler.ProxyRequest(cfg.ChatServiceURL))
		chatRoutes.Any("/*path", handler.ProxyRequest(cfg.ChatServiceURL))
	}

	return router
}

