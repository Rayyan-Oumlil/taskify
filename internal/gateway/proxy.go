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
func (g *gateway) proxy(service string) gin.HandlerFunc {
	return func(c *gin.Context) {
		body, err := io.ReadAll(http.MaxBytesReader(c.Writer, c.Request.Body, maxBody))
		if err != nil {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "request too large"})
			return
		}
		status, response, err := g.send(c, c.Request.Method, service+c.Request.URL.Path, c.GetString(demo.Header), body)
		if err != nil {
			log.Printf("proxy %s: %v", c.FullPath(), err)
			c.JSON(http.StatusBadGateway, gin.H{"error": "failed to reach service"})
			return
		}
		c.Data(status, "application/json; charset=utf-8", response)
	}
}

func (g *gateway) send(c *gin.Context, method, url, workspace string, body []byte) (int, []byte, error) {
	req, err := http.NewRequestWithContext(c.Request.Context(), method, url, bytes.NewReader(body))
	if err != nil {
		return 0, nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set(demo.Header, workspace)
	resp, err := g.client.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()
	response, err := io.ReadAll(resp.Body)
	return resp.StatusCode, response, err
}
