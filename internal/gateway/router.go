// Package gateway is the only public entry point: it issues demo sessions and forwards
// an explicit list of routes to the services.
package gateway

import (
	"net/http"
	"strings"
	"time"

	"taskapp/internal/document"
	"taskapp/pkg/config"
	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

const maxBody = 32 << 10

// maxUpload fits the largest file the document service accepts, once in base64, and its details.
const maxUpload = document.MaxFile*4/3 + maxBody

type gateway struct {
	cfg      *config.Config
	secret   []byte
	client   *http.Client
	sessions *limiter
	now      func() time.Time
}

// SetupRouter builds the gateway. Anything not listed here is a 404, including the
// user and team services, which the demo does not use.
func SetupRouter(cfg *config.Config, secret []byte) (*gin.Engine, error) {
	g := &gateway{
		cfg:      cfg,
		secret:   secret,
		client:   &http.Client{Timeout: 10 * time.Second},
		sessions: newLimiter(30, 600, time.Hour),
		now:      time.Now,
	}
	router := gin.Default()
	router.RedirectTrailingSlash = false
	// Only believe X-Forwarded-For from the reverse proxy on a private network.
	if err := router.SetTrustedProxies([]string{"127.0.0.1", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"}); err != nil {
		return nil, err
	}
	router.Use(cors)

	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "service": "api-gateway"})
	})
	router.POST("/session", g.createSession)

	api := router.Group("/", g.authenticate)
	api.GET("/state", g.getState)
	api.DELETE("/projects/:id", g.deleteProject)
	forward := func(method, path, service string) { api.Handle(method, path, g.proxy(service, maxBody)) }
	forward(http.MethodGet, "/tasks", cfg.TaskServiceURL)
	forward(http.MethodPost, "/tasks", cfg.TaskServiceURL)
	forward(http.MethodPut, "/tasks/:id", cfg.TaskServiceURL)
	forward(http.MethodDelete, "/tasks/:id", cfg.TaskServiceURL)
	forward(http.MethodPost, "/tasks/:id/restore", cfg.TaskServiceURL)
	forward(http.MethodPost, "/tasks/:id/comments", cfg.TaskServiceURL)
	forward(http.MethodGet, "/notes", cfg.TaskServiceURL)
	forward(http.MethodPost, "/notes", cfg.TaskServiceURL)
	forward(http.MethodPut, "/notes/:id", cfg.TaskServiceURL)
	forward(http.MethodDelete, "/notes/:id", cfg.TaskServiceURL)
	forward(http.MethodGet, "/projects", cfg.ProjectServiceURL)
	forward(http.MethodPost, "/projects", cfg.ProjectServiceURL)
	forward(http.MethodPut, "/projects/:id", cfg.ProjectServiceURL)
	forward(http.MethodGet, "/chats", cfg.ChatServiceURL)
	forward(http.MethodPost, "/chats", cfg.ChatServiceURL)
	forward(http.MethodPut, "/chats/:id/read", cfg.ChatServiceURL)
	forward(http.MethodPost, "/chats/:id/messages", cfg.ChatServiceURL)
	forward(http.MethodGet, "/documents", cfg.DocumentServiceURL)
	api.POST("/documents", g.proxy(cfg.DocumentServiceURL, maxUpload))
	forward(http.MethodGet, "/documents/:id/contents", cfg.DocumentServiceURL)
	forward(http.MethodPost, "/documents/:id/restore", cfg.DocumentServiceURL)
	forward(http.MethodDelete, "/documents/:id", cfg.DocumentServiceURL)
	forward(http.MethodGet, "/notifications", cfg.NotificationServiceURL)
	forward(http.MethodPost, "/notifications", cfg.NotificationServiceURL)

	// Everything not listed above, including the user and team services.
	router.NoRoute(func(c *gin.Context) { c.JSON(http.StatusNotFound, gin.H{"error": "not found"}) })
	return router, nil
}

// cors allows any origin: requests carry a bearer token, never cookies.
func cors(c *gin.Context) {
	c.Header("Access-Control-Allow-Origin", "*")
	c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type")
	c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
	// Lets the browser skip the extra permission request before every call.
	c.Header("Access-Control-Max-Age", "7200")
	c.Header("X-Content-Type-Options", "nosniff")
	if c.Request.Method == http.MethodOptions {
		c.AbortWithStatus(http.StatusNoContent)
		return
	}
	c.Next()
}

func workspaceOf(c *gin.Context) string { return c.GetString(demo.Header) }

func (g *gateway) authenticate(c *gin.Context) {
	token, found := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
	workspace, err := verifyToken(g.secret, token, g.now())
	if !found || err != nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": errToken.Error()})
		return
	}
	c.Set(demo.Header, workspace)
	c.Next()
}
