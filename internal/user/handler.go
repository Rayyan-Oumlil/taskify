package user

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// Handler handles HTTP requests for users
type Handler struct {
	service *Service
}

// NewHandler creates a new user handler
func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// Register handles user registration
func (h *Handler) Register(c *gin.Context) {
	var req CreateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.service.Register(&req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Return user with name field (not username) for frontend compatibility
	response := gin.H{
		"id":        user.ID,
		"name":      user.Name,
		"email":     user.Email,
		"image_url": user.ImageURL,
		"working_hours_start":   user.WorkingHoursStart,
		"working_hours_end":     user.WorkingHoursEnd,
		"working_hours_timezone": user.WorkingHoursTimezone,
		"team":      user.Team,
		"created_at": user.CreatedAt,
	}
	c.JSON(http.StatusCreated, response)
}

// Login handles user login
func (h *Handler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.service.Login(&req)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	response := LoginResponse{
		User:  user,
		Token: "dummy-token", // In production, generate JWT
	}

	c.JSON(http.StatusOK, response)
}

// GetUser handles getting a user by ID
func (h *Handler) GetUser(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid user ID"})
		return
	}

	user, err := h.service.GetUser(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	// Return user with name field (not username) for frontend compatibility
	response := gin.H{
		"id":        user.ID,
		"name":      user.Name,
		"email":     user.Email,
		"image_url": user.ImageURL,
		"working_hours_start":   user.WorkingHoursStart,
		"working_hours_end":     user.WorkingHoursEnd,
		"working_hours_timezone": user.WorkingHoursTimezone,
		"team":      user.Team,
		"created_at": user.CreatedAt,
	}
	c.JSON(http.StatusOK, response)
}

// GetAllUsers handles getting all users
func (h *Handler) GetAllUsers(c *gin.Context) {
	users, err := h.service.GetAllUsers()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Convert users to frontend-compatible format with name field
	response := make([]gin.H, len(users))
	for i, user := range users {
		response[i] = gin.H{
			"id":        user.ID,
			"name":      user.Name,
			"email":     user.Email,
			"image_url": user.ImageURL,
			"working_hours_start":   user.WorkingHoursStart,
			"working_hours_end":     user.WorkingHoursEnd,
			"working_hours_timezone": user.WorkingHoursTimezone,
			"team":      user.Team,
			"created_at": user.CreatedAt,
		}
	}

	c.JSON(http.StatusOK, response)
}

// SetupRoutes sets up the routes for user service
func (h *Handler) SetupRoutes(router *gin.Engine) {
	api := router.Group("/users")
	{
		api.POST("/register", h.Register)
		api.POST("/login", h.Login)
		api.GET("", h.GetAllUsers) // GET /users - get all users
		api.GET("/:id", h.GetUser)  // GET /users/:id - get user by ID
	}
}

