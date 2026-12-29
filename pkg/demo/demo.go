// Package demo holds what every service needs to keep visitors' demo workspaces apart.
package demo

import (
	"errors"
	"log"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

// Header carries the workspace id. Only the gateway sets it; services are not exposed publicly.
const Header = "X-Workspace-ID"

// Retention is how long a workspace's rows are kept. It outlives the gateway's session lifetime.
const Retention = "8 days"

// UndoWindow is how long a deleted row can still be restored.
const UndoWindow = "10 minutes"

var workspacePattern = regexp.MustCompile(`^[a-f0-9]{32}$`)

var (
	ErrNotFound = errors.New("not found")
	ErrLimit    = errors.New("demo limit reached")
)

// Invalid is an error caused by the request, safe to show to the caller.
type Invalid string

func (e Invalid) Error() string { return string(e) }

// SeedRequest asks a service to fill a new workspace with sample data.
type SeedRequest struct {
	Today    string `json:"today"`
	Projects []int  `json:"projects"`
}

// Require rejects any request that does not name a workspace.
func Require() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !workspacePattern.MatchString(c.GetHeader(Header)) {
			c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "missing workspace"})
			return
		}
		c.Next()
	}
}

// Workspace returns the workspace of a request that passed Require.
func Workspace(c *gin.Context) string { return c.GetHeader(Header) }

// Fail writes the response for err without leaking internal details.
func Fail(c *gin.Context, err error) {
	var invalid Invalid
	switch {
	case errors.As(err, &invalid):
		c.JSON(http.StatusBadRequest, gin.H{"error": invalid.Error()})
	case errors.Is(err, ErrNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
	case errors.Is(err, ErrLimit):
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
	default:
		log.Printf("%s %s: %v", c.Request.Method, c.FullPath(), err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "something went wrong"})
	}
}

// Text trims value and checks its length. An empty value is an error when required is true.
func Text(field, value string, max int, required bool) (string, error) {
	value = strings.TrimSpace(value)
	if required && value == "" {
		return "", Invalid(field + " is required")
	}
	if utf8.RuneCountInString(value) > max {
		return "", Invalid(field + " is too long")
	}
	return value, nil
}

// Date checks a yyyy-mm-dd string.
func Date(field, value string) (time.Time, error) {
	t, err := time.Parse("2006-01-02", value)
	if err != nil {
		return time.Time{}, Invalid(field + " must be a date")
	}
	return t, nil
}

// Day returns today plus n days, as yyyy-mm-dd.
func Day(today time.Time, n int) string { return today.AddDate(0, 0, n).Format("2006-01-02") }
