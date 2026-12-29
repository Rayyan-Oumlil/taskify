package task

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
	api.GET("/tasks", h.list)
	api.POST("/tasks", h.create)
	api.PUT("/tasks/:id", h.update)
	api.DELETE("/tasks/:id", h.delete)
	api.POST("/tasks/:id/restore", h.restore)
	api.POST("/tasks/:id/comments", h.comment)
	api.GET("/notes", h.listNotes)
	api.POST("/notes", h.createNote)
	api.PUT("/notes/:id", h.updateNote)
	api.DELETE("/notes/:id", h.deleteNote)
	api.DELETE("/internal/projects/:id", h.deleteProject)
	api.POST("/internal/seed", h.seed)
}

func (h *Handler) list(c *gin.Context) {
	tasks, err := h.service.List(demo.Workspace(c))
	respond(c, http.StatusOK, tasks, err)
}

func (h *Handler) create(c *gin.Context) {
	var req Task
	if !bind(c, &req) {
		return
	}
	t, err := h.service.Create(demo.Workspace(c), req)
	respond(c, http.StatusCreated, t, err)
}

func (h *Handler) update(c *gin.Context) {
	var req UpdateTaskRequest
	id, ok := id(c)
	if !ok || !bind(c, &req) {
		return
	}
	respond(c, http.StatusOK, gin.H{}, h.service.Update(demo.Workspace(c), id, req))
}

func (h *Handler) delete(c *gin.Context) {
	if id, ok := id(c); ok {
		respond(c, http.StatusOK, gin.H{}, h.service.Delete(demo.Workspace(c), id))
	}
}

func (h *Handler) restore(c *gin.Context) {
	if id, ok := id(c); ok {
		respond(c, http.StatusOK, gin.H{}, h.service.Restore(demo.Workspace(c), id))
	}
}

func (h *Handler) comment(c *gin.Context) {
	var req CommentRequest
	id, ok := id(c)
	if !ok || !bind(c, &req) {
		return
	}
	respond(c, http.StatusCreated, gin.H{}, h.service.Comment(demo.Workspace(c), id, req))
}

func (h *Handler) listNotes(c *gin.Context) {
	notes, err := h.service.Notes(demo.Workspace(c))
	respond(c, http.StatusOK, notes, err)
}

func (h *Handler) createNote(c *gin.Context) {
	var req Note
	if !bind(c, &req) {
		return
	}
	n, err := h.service.CreateNote(demo.Workspace(c), req)
	respond(c, http.StatusCreated, n, err)
}

func (h *Handler) updateNote(c *gin.Context) {
	var req UpdateNoteRequest
	id, ok := id(c)
	if !ok || !bind(c, &req) {
		return
	}
	respond(c, http.StatusOK, gin.H{}, h.service.SetNoteDone(demo.Workspace(c), id, req.Done))
}

func (h *Handler) deleteNote(c *gin.Context) {
	if id, ok := id(c); ok {
		respond(c, http.StatusOK, gin.H{}, h.service.DeleteNote(demo.Workspace(c), id))
	}
}

func (h *Handler) deleteProject(c *gin.Context) {
	if id, ok := id(c); ok {
		respond(c, http.StatusOK, gin.H{}, h.service.DeleteProject(demo.Workspace(c), id))
	}
}

func (h *Handler) seed(c *gin.Context) {
	var req demo.SeedRequest
	if !bind(c, &req) {
		return
	}
	respond(c, http.StatusOK, gin.H{}, h.service.Seed(demo.Workspace(c), req))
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
