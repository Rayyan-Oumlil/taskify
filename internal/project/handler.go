package project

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
	api.GET("/projects", h.list)
	api.POST("/projects", h.create)
	api.PUT("/projects/:id", h.rename)
	api.DELETE("/projects/:id", h.delete)
	api.POST("/internal/seed", h.seed)
}

func (h *Handler) list(c *gin.Context) {
	projects, err := h.service.List(demo.Workspace(c))
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, projects)
}

func (h *Handler) create(c *gin.Context) {
	var req Project
	if err := c.ShouldBindJSON(&req); err != nil {
		demo.Fail(c, demo.Invalid("invalid request body"))
		return
	}
	p, err := h.service.Create(demo.Workspace(c), req)
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusCreated, p)
}

func (h *Handler) rename(c *gin.Context) {
	var req Project
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || c.ShouldBindJSON(&req) != nil {
		demo.Fail(c, demo.Invalid("invalid request"))
		return
	}
	if err := h.service.Rename(demo.Workspace(c), id, req.Name); err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{})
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

func (h *Handler) seed(c *gin.Context) {
	ids, err := h.service.Seed(demo.Workspace(c))
	if err != nil {
		demo.Fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"ids": ids})
}
