package gateway

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"

	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

// createSession gives a visitor a private workspace and has each service fill it with
// sample data. Projects go first because tasks and documents refer to them.
func (g *gateway) createSession(c *gin.Context) {
	var req demo.SeedRequest
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxBody)
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "today is required"})
		return
	}
	today, err := demo.Date("today", req.Today)
	if err != nil || today.Sub(g.now()).Abs().Hours() > 48 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "today must be the current date"})
		return
	}
	if !g.sessions.allow(c.ClientIP(), g.now()) {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "too many new demos, try again later"})
		return
	}
	workspace, err := newWorkspace()
	if err != nil {
		demo.Fail(c, err)
		return
	}

	seed := func(service string, body demo.SeedRequest, out any) error {
		payload, err := json.Marshal(body)
		if err != nil {
			return err
		}
		status, response, err := g.send(c, http.MethodPost, service+"/internal/seed", workspace, payload)
		if err != nil {
			return err
		}
		if status != http.StatusOK {
			return fmt.Errorf("%s answered %d: %s", service, status, response)
		}
		if out == nil {
			return nil
		}
		return json.Unmarshal(response, out)
	}

	var projects struct {
		IDs []int `json:"ids"`
	}
	err = seed(g.cfg.ProjectServiceURL, demo.SeedRequest{Today: req.Today}, &projects)
	for _, service := range []string{g.cfg.TaskServiceURL, g.cfg.DocumentServiceURL, g.cfg.ChatServiceURL, g.cfg.NotificationServiceURL} {
		if err == nil {
			err = seed(service, demo.SeedRequest{Today: req.Today, Projects: projects.IDs}, nil)
		}
	}
	if err != nil {
		log.Printf("seed: %v", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "could not set up the demo"})
		return
	}

	// The sample data is returned right away, which saves a first visit a second round trip.
	state, err := g.readState(c, workspace)
	if err != nil {
		log.Printf("state: %v", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "could not set up the demo"})
		return
	}
	expires := g.now().Add(SessionTTL)
	c.JSON(http.StatusCreated, gin.H{"token": signToken(g.secret, workspace, expires), "expiresAt": expires.UnixMilli(), "state": state})
}
