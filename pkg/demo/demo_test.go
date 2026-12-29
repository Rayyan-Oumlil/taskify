package demo

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestRequireRejectsMissingOrForgedWorkspace(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/x", Require(), func(c *gin.Context) { c.Status(http.StatusOK) })
	for value, want := range map[string]int{"": 400, "abc": 400, "' OR 1=1 --": 400, strings.Repeat("a", 32): 200} {
		req := httptest.NewRequest(http.MethodGet, "/x", nil)
		req.Header.Set(Header, value)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != want {
			t.Errorf("%q: got %d, want %d", value, w.Code, want)
		}
	}
}

func TestText(t *testing.T) {
	if _, err := Text("title", "   ", 10, true); err == nil {
		t.Error("blank required text accepted")
	}
	if _, err := Text("title", strings.Repeat("é", 11), 10, true); err == nil {
		t.Error("long text accepted")
	}
	if got, err := Text("title", "  éééé ", 4, true); err != nil || got != "éééé" {
		t.Errorf("got %q, %v", got, err)
	}
}
