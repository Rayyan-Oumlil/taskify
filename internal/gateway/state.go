package gateway

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// readState collects everything the web app shows. The services are asked at the same time,
// so a page costs the browser one request instead of six.
func (g *gateway) readState(c *gin.Context, workspace string) (map[string]json.RawMessage, error) {
	parts := []struct{ name, url string }{
		{"tasks", g.cfg.TaskServiceURL + "/tasks"},
		{"notes", g.cfg.TaskServiceURL + "/notes"},
		{"projects", g.cfg.ProjectServiceURL + "/projects"},
		{"chats", g.cfg.ChatServiceURL + "/chats"},
		{"documents", g.cfg.DocumentServiceURL + "/documents"},
		{"notifications", g.cfg.NotificationServiceURL + "/notifications"},
	}
	type answer struct {
		name string
		body []byte
		err  error
	}
	answers := make(chan answer, len(parts))
	for _, part := range parts {
		go func(name, url string) {
			status, body, err := g.send(c, http.MethodGet, url, workspace, nil)
			if err == nil && status != http.StatusOK {
				err = fmt.Errorf("answered %d: %s", status, body)
			}
			answers <- answer{name, body, err}
		}(part.name, part.url)
	}
	state := make(map[string]json.RawMessage, len(parts))
	var failed error
	for range parts {
		a := <-answers
		if a.err != nil {
			failed = errors.Join(failed, fmt.Errorf("%s: %w", a.name, a.err))
			continue
		}
		state[a.name] = a.body
	}
	return state, failed
}

func (g *gateway) getState(c *gin.Context) {
	state, err := g.readState(c, workspaceOf(c))
	if err != nil {
		log.Printf("state: %v", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "failed to reach service"})
		return
	}
	c.JSON(http.StatusOK, state)
}

// deleteProject removes a project with its tasks and files, which live in other services.
// The project goes last, so a failure part way can simply be tried again.
func (g *gateway) deleteProject(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id < 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}
	for _, url := range []string{
		fmt.Sprintf("%s/internal/projects/%d", g.cfg.TaskServiceURL, id),
		fmt.Sprintf("%s/internal/projects/%d", g.cfg.DocumentServiceURL, id),
		fmt.Sprintf("%s/projects/%d", g.cfg.ProjectServiceURL, id),
	} {
		status, body, err := g.send(c, http.MethodDelete, url, workspaceOf(c), nil)
		if err != nil {
			log.Printf("delete project: %v", err)
			c.JSON(http.StatusBadGateway, gin.H{"error": "failed to reach service"})
			return
		}
		if status != http.StatusOK {
			c.Data(status, "application/json; charset=utf-8", body)
			return
		}
	}
	c.JSON(http.StatusOK, gin.H{})
}
