package gateway

import (
	"bytes"
	"io"
	"net/http"
	"taskapp/pkg/config"

	"github.com/gin-gonic/gin"
)

// Handler handles API Gateway requests
type Handler struct {
	config *config.Config
	client *http.Client
}

// NewHandler creates a new gateway handler
func NewHandler(cfg *config.Config) *Handler {
	return &Handler{
		config: cfg,
		client: &http.Client{},
	}
}

// ProxyRequest proxies a request to a target service
func (h *Handler) ProxyRequest(targetURL string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Handle OPTIONS preflight requests
		if c.Request.Method == "OPTIONS" {
			c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
			c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
			c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
			c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")
			c.AbortWithStatus(204)
			return
		}

		// Build target URL
		url := targetURL + c.Request.URL.Path
		if c.Request.URL.RawQuery != "" {
			url += "?" + c.Request.URL.RawQuery
		}

		// Create request
		var body io.Reader
		if c.Request.Body != nil {
			bodyBytes, err := io.ReadAll(c.Request.Body)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to read request body"})
				return
			}
			body = bytes.NewBuffer(bodyBytes)
		}

		req, err := http.NewRequest(c.Request.Method, url, body)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create request"})
			return
		}

		// Copy headers
		for key, values := range c.Request.Header {
			for _, value := range values {
				req.Header.Add(key, value)
			}
		}

		// Make request
		resp, err := h.client.Do(req)
		if err != nil {
			c.JSON(http.StatusBadGateway, gin.H{"error": "failed to reach service"})
			return
		}
		defer resp.Body.Close()

		// Read response
		respBody, err := io.ReadAll(resp.Body)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to read response"})
			return
		}

		// Set response headers (but preserve CORS headers)
		for key, values := range resp.Header {
			// Skip CORS-related headers from backend, we'll set our own
			if key == "Access-Control-Allow-Origin" || 
			   key == "Access-Control-Allow-Methods" || 
			   key == "Access-Control-Allow-Headers" ||
			   key == "Access-Control-Allow-Credentials" {
				continue
			}
			for _, value := range values {
				c.Header(key, value)
			}
		}

		// Ensure CORS headers are set BEFORE writing response
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		// Set content type if not already set
		contentType := resp.Header.Get("Content-Type")
		if contentType == "" {
			contentType = "application/json"
		}

		// Return response
		c.Data(resp.StatusCode, contentType, respBody)
	}
}

// HealthCheck handles health check requests
func (h *Handler) HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status": "healthy",
		"service": "api-gateway",
	})
}

