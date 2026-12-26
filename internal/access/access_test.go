package access

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func request(g *Gate, action, body string, c *http.Cookie) *httptest.ResponseRecorder {
	r := httptest.NewRequest("POST", "http://reader.test/auth/"+action, strings.NewReader(body))
	r.Header.Set("Origin", "http://reader.test")
	r.Header.Set("X-Fealdhord", "1")
	if c != nil {
		r.AddCookie(c)
	}
	w := httptest.NewRecorder()
	g.Auth(w, r)
	return w
}
func gate(t *testing.T, dir string, web bool) *Gate {
	t.Helper()
	g, e := New(dir, web)
	if e != nil {
		t.Fatal(e)
	}
	return g
}

const pw = `{"password":"test-only"}`

func TestFirstWriterAndRevocation(t *testing.T) {
	dir := t.TempDir()
	g := gate(t, dir, true)
	result := make(chan *httptest.ResponseRecorder, 2)
	for range 2 {
		go func() { result <- request(g, "setup", pw, nil) }()
	}
	a, b := <-result, <-result
	if b.Code == 204 {
		a, b = b, a
	}
	if a.Code != 204 || b.Code != 409 || len(b.Result().Cookies()) > 0 {
		t.Fatal(a.Code, b.Code)
	}
	c := a.Result().Cookies()[0]
	if !c.HttpOnly || c.SameSite != http.SameSiteStrictMode {
		t.Fatal("cookie")
	}
	done := g.sessions[c.Value].done
	if request(g, "disable", pw, c).Code != 403 {
		t.Fatal("disabled web password")
	}
	if request(g, "logout", "{}", c).Code != 204 {
		t.Fatal("logout")
	}
	select {
	case <-done:
	default:
		t.Fatal("session still active")
	}
	for _, p := range []string{"/wails/events", "/wails/stream/ws", "/wails/runtime", "/files/export", "/media/1"} {
		r := httptest.NewRequest("GET", p, nil)
		r.AddCookie(c)
		w := httptest.NewRecorder()
		g.Guard(http.NotFoundHandler()).ServeHTTP(w, r)
		if w.Code != 401 {
			t.Fatal(p, w.Code)
		}
	}
	restarted := gate(t, dir, true)
	if request(restarted, "setup", pw, nil).Code != 409 || request(restarted, "login", pw, nil).Code != 204 {
		t.Fatal("restart")
	}
}
func TestRulesRecovery(t *testing.T) {
	dir := t.TempDir()
	g := gate(t, dir, true)
	c := request(g, "setup", pw, nil).Result().Cookies()[0]
	r := httptest.NewRequest("POST", "http://reader.test/wails/runtime", nil)
	r.Header.Set("Origin", "http://other.test")
	if g.accept(r) {
		t.Fatal("cross-origin")
	}
	if request(g, "rules", `{"rules":{"hosts":["other.test"]}}`, c).Code != 204 || request(g, "status", "{}", c).Code != 403 {
		t.Fatal("host")
	}
	if err := os.WriteFile(filepath.Join(dir, "server.yaml"), []byte("hosts: []\norigins: []\n"), 0600); err != nil {
		t.Fatal(err)
	}
	restarted := gate(t, dir, true)
	if request(restarted, "login", pw, nil).Code != 204 {
		t.Fatal("recovery")
	}
}
func TestDesktopLock(t *testing.T) {
	dir := t.TempDir()
	g := gate(t, dir, false)
	r := httptest.NewRequest("GET", "/", nil)
	if !g.authenticated(r) || request(g, "setup", pw, nil).Code != 204 {
		t.Fatal("initial state")
	}
	g = gate(t, dir, false)
	if g.authenticated(r) || request(g, "login", pw, nil).Code != 204 || !g.authenticated(r) {
		t.Fatal("unlock")
	}
	if request(g, "disable", `{"current":"bad"}`, nil).Code != 401 || request(g, "disable", `{"current":"test-only"}`, nil).Code != 204 || !gate(t, dir, false).authenticated(r) {
		t.Fatal("disable")
	}
}
func TestSecretsBoundToReference(t *testing.T) {
	dir := t.TempDir()
	s, e := gate(t, dir, true).Secrets()
	if e != nil {
		t.Fatal(e)
	}
	if e = s.Set("one", "private"); e != nil {
		t.Fatal(e)
	}
	s, e = gate(t, dir, true).Secrets()
	if e != nil {
		t.Fatal(e)
	}
	if v, e := s.Get("one"); e != nil || v != "private" {
		t.Fatal("roundtrip")
	}
	if e = os.Rename(filepath.Join(dir, secretName("one")), filepath.Join(dir, secretName("two"))); e != nil {
		t.Fatal(e)
	}
	if _, e = s.Get("two"); e == nil {
		t.Fatal("reference substitution")
	}
}
