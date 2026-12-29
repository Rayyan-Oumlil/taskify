package gateway

import (
	"bytes"
	"io"
	"log"
	"net/http"

	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

// proxy forwards a request. No client header is passed on except the content type, so a
// caller cannot choose a workspace.
func (g *gateway) proxy(service string, limit int64) gin.HandlerFunc {
	return func(c *gin.Context) {
		body, err := io.ReadAll(http.MaxBytesReader(c.Writer, c.Request.Body, limit))
		if err != nil {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "request too large"})
			return
		}
		answer, err := g.send(c, c.Request.Method, service+c.Request.URL.Path, workspaceOf(c), body)
		if err != nil {
			log.Printf("proxy %s: %v", c.FullPath(), err)
			c.JSON(http.StatusBadGateway, gin.H{"error": "failed to reach service"})
			return
		}
		c.Data(answer.status, answer.contentType, answer.body)
	}
}

type reply struct {
	status      int
	contentType string
	body        []byte
}

func (g *gateway) send(c *gin.Context, method, url, workspace string, body []byte) (reply, error) {
	req, err := http.NewRequestWithContext(c.Request.Context(), method, url, bytes.NewReader(body))
	if err != nil {
		return reply{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set(demo.Header, workspace)
	resp, err := g.client.Do(req)
	if err != nil {
		return reply{}, err
	}
	defer resp.Body.Close()
	response, err := io.ReadAll(resp.Body)
	return reply{resp.StatusCode, resp.Header.Get("Content-Type"), response}, err
}
