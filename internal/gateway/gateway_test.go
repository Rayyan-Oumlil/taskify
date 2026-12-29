package gateway

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"taskapp/pkg/config"
	"taskapp/pkg/demo"

	"github.com/gin-gonic/gin"
)

var secret = []byte("0123456789abcdef0123456789abcdef")

func setup(t *testing.T) (*gin.Engine, *http.Header) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	seen := &http.Header{}
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		*seen = r.Header.Clone()
		if strings.HasSuffix(r.URL.Path, "/internal/seed") {
			_, _ = io.WriteString(w, `{"ids":[1,2,3]}`)
			return
		}
		_, _ = io.WriteString(w, `[]`)
	}))
	t.Cleanup(service.Close)
	cfg := &config.Config{TaskServiceURL: service.URL, ProjectServiceURL: service.URL, ChatServiceURL: service.URL,
		DocumentServiceURL: service.URL, NotificationServiceURL: service.URL, UserServiceURL: service.URL}
	router, err := SetupRouter(cfg, secret)
	if err != nil {
		t.Fatal(err)
	}
	return router, seen
}

func call(r *gin.Engine, method, path, token, body string, headers ...string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func valid() string {
	return signToken(secret, strings.Repeat("a", 32), time.Now().Add(time.Hour))
}

func TestToken(t *testing.T) {
	ws := strings.Repeat("b", 32)
	now := time.Now()
	token := signToken(secret, ws, now.Add(time.Hour))
	if got, err := verifyToken(secret, token, now); err != nil || got != ws {
		t.Fatalf("got %q %v", got, err)
	}
	for name, bad := range map[string]string{
		"tampered workspace": strings.Replace(token, ws, strings.Repeat("c", 32), 1),
		"other secret":       signToken([]byte("another-secret-another-secret-xx"), ws, now.Add(time.Hour)),
		"expired":            signToken(secret, ws, now.Add(-time.Second)),
		"garbage":            "a.b",
	} {
		if _, err := verifyToken(secret, bad, now); err == nil {
			t.Errorf("%s accepted", name)
		}
	}
}

func TestEverythingNeedsASession(t *testing.T) {
	r, _ := setup(t)
	for _, path := range []string{"/tasks", "/projects", "/chats", "/documents", "/notes", "/notifications"} {
		if w := call(r, http.MethodGet, path, "", ""); w.Code != http.StatusUnauthorized {
			t.Errorf("%s without token: %d", path, w.Code)
		}
	}
}

func TestUnlistedRoutesAreClosed(t *testing.T) {
	r, _ := setup(t)
	for _, c := range [][2]string{{"GET", "/users"}, {"POST", "/users/register"}, {"GET", "/teams"}, {"POST", "/internal/seed"}, {"DELETE", "/chats/1"}, {"GET", "/tasks/1"}} {
		if w := call(r, c[0], c[1], valid(), ""); w.Code != http.StatusNotFound {
			t.Errorf("%s %s: %d", c[0], c[1], w.Code)
		}
	}
}

func TestClientCannotChooseItsWorkspace(t *testing.T) {
	r, seen := setup(t)
	w := call(r, http.MethodGet, "/tasks", valid(), "", demo.Header, strings.Repeat("f", 32))
	if w.Code != http.StatusOK || seen.Get(demo.Header) != strings.Repeat("a", 32) {
		t.Fatalf("code %d, workspace %q", w.Code, seen.Get(demo.Header))
	}
	if seen.Get("Authorization") != "" {
		t.Error("token forwarded to a service")
	}
}

func TestLargeBodiesAreRefused(t *testing.T) {
	r, _ := setup(t)
	if w := call(r, http.MethodPost, "/tasks", valid(), strings.Repeat("x", maxBody+1)); w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("got %d", w.Code)
	}
}

func TestSessionIsRateLimited(t *testing.T) {
	r, _ := setup(t)
	body := `{"today":"` + time.Now().Format("2006-01-02") + `"}`
	for i := 0; i < 30; i++ {
		if w := call(r, http.MethodPost, "/session", "", body); w.Code != http.StatusCreated {
			t.Fatalf("session %d: %d %s", i, w.Code, w.Body)
		}
	}
	if w := call(r, http.MethodPost, "/session", "", body); w.Code != http.StatusTooManyRequests {
		t.Fatalf("got %d", w.Code)
	}
	if w := call(r, http.MethodPost, "/session", "", `{"today":"1999-01-01"}`); w.Code != http.StatusBadRequest {
		t.Fatalf("old date: %d", w.Code)
	}
}
