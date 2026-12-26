package access

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"go.yaml.in/yaml/v4"
	"golang.org/x/crypto/bcrypt"
)

type Rules struct {
	Hosts   []string `json:"hosts" yaml:"hosts"`
	Origins []string `json:"origins" yaml:"origins"`
}
type session struct {
	expires time.Time
	done    chan struct{}
}
type Gate struct {
	sync.Mutex
	web      bool
	dir      string
	hash     []byte
	unlocked bool
	rules    Rules
	sessions map[string]*session
	failures int
	retry    time.Time
}

func New(dir string, web bool) (*Gate, error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	g := &Gate{web: web, dir: dir, sessions: make(map[string]*session)}
	b, err := os.ReadFile(filepath.Join(dir, "password.hash"))
	if err == nil {
		if _, err = bcrypt.Cost(b); err != nil {
			return nil, err
		}
		g.hash = b
	} else if !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	if web {
		b, err = os.ReadFile(filepath.Join(dir, "server.yaml"))
		if errors.Is(err, os.ErrNotExist) {
			err = g.saveRules(Rules{Hosts: []string{}, Origins: []string{}})
		} else if err == nil {
			d := yaml.NewDecoder(strings.NewReader(string(b)))
			d.KnownFields(true)
			err = d.Decode(&g.rules)
			if err == nil && !g.rules.valid() {
				return nil, errors.New("访问规则无效")
			}
		}
		if err != nil {
			return nil, err
		}
	}
	return g, nil
}
func (r Rules) valid() bool {
	for _, h := range r.Hosts {
		u, e := url.Parse("http://" + h)
		if e != nil || h == "" || u.Host != h || u.Hostname() == "" {
			return false
		}
	}
	for _, s := range r.Origins {
		u, e := url.Parse(s)
		if e != nil || u.Hostname() == "" || (u.Scheme != "https" && u.Scheme != "http") || s != u.Scheme+"://"+u.Host {
			return false
		}
	}
	return true
}
func (g *Gate) write(name string, b []byte, first bool) error {
	return writeFile(g.dir, name, b, first)
}
func writeFile(dir, name string, b []byte, first bool) error {
	f, e := os.CreateTemp(dir, ".access-*")
	if e != nil {
		return e
	}
	defer os.Remove(f.Name())
	_, e = f.Write(b)
	closeErr := f.Close()
	if e != nil {
		return e
	}
	if closeErr != nil {
		return closeErr
	}
	dest := filepath.Join(dir, name)
	if first {
		return os.Link(f.Name(), dest)
	}
	return os.Rename(f.Name(), dest)
}
func (g *Gate) saveRules(r Rules) error {
	b, e := yaml.Marshal(r)
	if e != nil {
		return e
	}
	if e = g.write("server.yaml", b, false); e == nil {
		g.rules = r
	}
	return e
}
func allowed(values []string, value string) bool {
	for _, v := range values {
		if strings.EqualFold(v, value) {
			return true
		}
	}
	return len(values) == 0
}
func (g *Gate) accept(r *http.Request) bool {
	if !g.web {
		return true
	}
	if !allowed(g.rules.Hosts, r.Host) {
		return false
	}
	origin := r.Header.Get("Origin")
	if origin == "" {
		return r.Method == "GET" && r.Header.Get("Upgrade") == "" || r.Method == "HEAD"
	}
	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	}
	return strings.EqualFold(origin, scheme+"://"+r.Host) && allowed(g.rules.Origins, origin)
}

const cookieName = "fh_session"

func (g *Gate) current(r *http.Request) (string, *session) {
	c, e := r.Cookie(cookieName)
	if e != nil {
		return "", nil
	}
	return c.Value, g.sessions[c.Value]
}
func (g *Gate) revoke(key string) {
	if s := g.sessions[key]; s != nil {
		close(s.done)
		delete(g.sessions, key)
	}
}
func (g *Gate) authenticated(r *http.Request) bool {
	if !g.web {
		return g.hash == nil || g.unlocked
	}
	_, s := g.current(r)
	return s != nil && time.Now().Before(s.expires)
}
func (g *Gate) Auth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != "POST" || r.Header.Get("X-Fealdhord") != "1" {
		w.WriteHeader(403)
		return
	}
	var in struct {
		Password, Current string
		Rules             *Rules
	}
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 16384)).Decode(&in) != nil {
		w.WriteHeader(400)
		return
	}
	g.Lock()
	defer g.Unlock()
	if !g.accept(r) {
		w.WriteHeader(403)
		return
	}
	ok := g.authenticated(r)
	action := strings.TrimPrefix(r.URL.Path, "/auth/")
	switch action {
	case "status":
		w.Header().Set("Content-Type", "application/json")
		out := map[string]any{"web": g.web, "configured": g.hash != nil, "authenticated": ok}
		if ok && g.web {
			out["rules"] = g.rules
		}
		json.NewEncoder(w).Encode(out)
		return
	case "logout":
		if g.web {
			http.SetCookie(w, &http.Cookie{Name: cookieName, Path: "/", MaxAge: -1, HttpOnly: true, Secure: r.TLS != nil, SameSite: http.SameSiteStrictMode})
		}
		key, _ := g.current(r)
		g.revoke(key)
		g.unlocked = false
	case "rules":
		if !ok || !g.web {
			w.WriteHeader(403)
			return
		}
		if in.Rules == nil || !in.Rules.valid() {
			w.WriteHeader(400)
			return
		}
		if e := g.saveRules(*in.Rules); e != nil {
			g.storageError(w)
			return
		}
	case "setup", "login", "change", "disable":
		if action == "setup" && g.hash != nil {
			w.WriteHeader(409)
			return
		}
		if action != "setup" && g.hash == nil || action == "disable" && g.web || (action == "change" || action == "disable") && !ok {
			w.WriteHeader(403)
			return
		}
		if time.Now().Before(g.retry) {
			w.WriteHeader(429)
			return
		}
		if action != "setup" {
			password := in.Current
			if action == "login" {
				password = in.Password
			}
			if len(password) > 72 || bcrypt.CompareHashAndPassword(g.hash, []byte(password)) != nil {
				g.failures++
				if g.failures >= 5 {
					g.retry = time.Now().Add(30 * time.Second)
					g.failures = 0
				}
				w.WriteHeader(401)
				return
			}
		}
		g.failures = 0
		if action == "disable" {
			if os.Remove(filepath.Join(g.dir, "password.hash")) != nil {
				g.storageError(w)
				return
			}
			g.hash = nil
		} else if action != "login" {
			if strings.TrimSpace(in.Password) == "" || len(in.Password) > 72 {
				w.WriteHeader(400)
				return
			}
			b, e := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
			if e != nil || g.write("password.hash", b, action == "setup") != nil {
				g.storageError(w)
				return
			}
			g.hash = b
			for k := range g.sessions {
				g.revoke(k)
			}
		}
		if g.web {
			old, _ := g.current(r)
			g.revoke(old)
			key := base64.RawURLEncoding.EncodeToString(randomBytes())
			s := &session{time.Now().Add(24 * time.Hour), make(chan struct{})}
			g.sessions[key] = s
			time.AfterFunc(time.Until(s.expires), func() { g.Lock(); defer g.Unlock(); g.revoke(key) })
			http.SetCookie(w, &http.Cookie{Name: cookieName, Value: key, Path: "/", Secure: r.TLS != nil, HttpOnly: true, SameSite: http.SameSiteStrictMode})
		} else {
			g.unlocked = true
		}
	default:
		w.WriteHeader(404)
		return
	}
	slog.Info("访问设置或会话已更新", "component", "access", "action", action)
	w.WriteHeader(204)
}
func randomBytes() []byte { b := make([]byte, 32); rand.Read(b); return b }
func (g *Gate) storageError(w http.ResponseWriter) {
	slog.Error("访问配置写入失败", "component", "access")
	w.WriteHeader(500)
}
