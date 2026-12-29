package chat

import (
	"net/http"
	"strconv"

	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

type Handler struct{ service *Service }

func NewHandler(service *Service) *Handler { return &Handler{service: service} }

func (h *Handler) SetupRoutes(router *gin.Engine) {
	api := router.Group("/", demo.Require())
	api.GET("/chats", h.list)
	api.POST("/chats", h.open)
	api.PUT("/chats/:id/read", h.read)
	api.POST("/chats/:id/messages", h.send)
	api.POST("/internal/seed", h.seed)
}

func (h *Handler) list(c *gin.Context) {
	chats, err := h.service.List(demo.Workspace(c))
	respond(c, http.StatusOK, chats, err)
}

func (h *Handler) open(c *gin.Context) {
	var req Chat
	if !bind(c, &req) {
		return
	}
	id, err := h.service.Open(demo.Workspace(c), req)
	respond(c, http.StatusOK, gin.H{"id": id}, err)
}

func (h *Handler) read(c *gin.Context) {
	if id, ok := id(c); ok {
		respond(c, http.StatusOK, gin.H{}, h.service.MarkRead(demo.Workspace(c), id))
	}
}

func (h *Handler) send(c *gin.Context) {
	var req Message
	id, ok := id(c)
	if !ok || !bind(c, &req) {
		return
	}
	respond(c, http.StatusCreated, gin.H{}, h.service.Send(demo.Workspace(c), id, req.Content))
}

func (h *Handler) seed(c *gin.Context) {
	respond(c, http.StatusOK, gin.H{}, h.service.Seed(demo.Workspace(c)))
}

func bind(c *gin.Context, out any) bool {
	if err := c.ShouldBindJSON(out); err != nil {
		demo.Fail(c, demo.Invalid("invalid request body"))
		return false
	}
	return true
}

func id(c *gin.Context) (int, bool) {
	n, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		demo.Fail(c, demo.Invalid("invalid id"))
		return 0, false
	}
	return n, true
}

func respond(c *gin.Context, status int, body any, err error) {
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(status, body)
}
