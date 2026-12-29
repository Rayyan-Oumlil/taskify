package notification

import (
	"net/http"

	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

type Handler struct{ service *Service }

func NewHandler(service *Service) *Handler { return &Handler{service: service} }

func (h *Handler) SetupRoutes(router *gin.Engine) {
	api := router.Group("/", demo.Require())
	api.GET("/notifications", h.list)
	api.POST("/notifications", h.create)
	api.POST("/internal/seed", h.seed)
}

func (h *Handler) list(c *gin.Context) {
	items, err := h.service.List(demo.Workspace(c))
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *Handler) create(c *gin.Context) {
	var req Notification
	if err := c.ShouldBindJSON(&req); err != nil {
		demo.Fail(c, demo.Invalid("invalid request body"))
		return
	}
	n, err := h.service.Create(demo.Workspace(c), req.Message)
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusCreated, n)
}

func (h *Handler) seed(c *gin.Context) {
	if err := h.service.Seed(demo.Workspace(c)); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}
