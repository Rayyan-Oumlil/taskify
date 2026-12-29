package document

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
	api.GET("/documents", h.list)
	api.POST("/documents", h.create)
	api.GET("/documents/:id/contents", h.contents)
	api.DELETE("/documents/:id", h.delete)
	api.POST("/documents/:id/restore", h.restore)
	api.DELETE("/internal/projects/:id", h.deleteProject)
	api.POST("/internal/seed", h.seed)
}

func (h *Handler) list(c *gin.Context) {
	docs, err := h.service.List(demo.Workspace(c))
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, docs)
}

func (h *Handler) create(c *gin.Context) {
	var req Document
	if err := c.ShouldBindJSON(&req); err != nil {
		demo.Fail(c, demo.Invalid("invalid request body"))
		return
	}
	d, err := h.service.Create(demo.Workspace(c), req)
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusCreated, d)
}

func (h *Handler) delete(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		demo.Fail(c, demo.Invalid("invalid id"))
		return
	}
	if err := h.service.Delete(demo.Workspace(c), id); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

// contents never says what kind of file it is, so a browser cannot run an uploaded page.
func (h *Handler) contents(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		demo.Fail(c, demo.Invalid("invalid id"))
		return
	}
	contents, err := h.service.Contents(demo.Workspace(c), id)
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.Data(http.StatusOK, "application/octet-stream", contents)
}

func (h *Handler) restore(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		demo.Fail(c, demo.Invalid("invalid id"))
		return
	}
	if err := h.service.Restore(demo.Workspace(c), id); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

func (h *Handler) deleteProject(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		demo.Fail(c, demo.Invalid("invalid id"))
		return
	}
	if err := h.service.DeleteProject(demo.Workspace(c), id); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

func (h *Handler) seed(c *gin.Context) {
	var req demo.SeedRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		demo.Fail(c, demo.Invalid("invalid request body"))
		return
	}
	if err := h.service.Seed(demo.Workspace(c), req); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}
