package access

import (
	"bufio"
	"bytes"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"path"
	"strings"
)

// Hijack 后 HTTP 请求已不再管理连接，注销时必须主动关闭。
type trackedWriter struct {
	http.ResponseWriter
	done   <-chan struct{}
	closed chan struct{}
}

func (w trackedWriter) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	c, b, e := http.NewResponseController(w.ResponseWriter).Hijack()
	if e == nil {
		go func() {
			select {
			case <-w.done:
				c.Close()
			case <-w.closed:
			}
		}()
	}
	return c, b, e
}
func (g *Gate) Guard(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := r.URL.Path
		if p != path.Clean(p) && p != path.Clean(p)+"/" {
			w.WriteHeader(400)
			return
		}
		if !g.web && strings.HasPrefix(p, "/auth/") {
			g.Auth(w, r)
			return
		}
		g.Lock()
		allowed := g.accept(r)
		ok := g.authenticated(r)
		_, s := g.current(r)
		g.Unlock()
		if !allowed {
			w.WriteHeader(403)
			return
		}
		public := (r.Method == "GET" || r.Method == "HEAD") && (p == "/" || p == "/index.html" || strings.HasPrefix(p, "/assets/") || strings.HasPrefix(p, "/material-icons/") || p == "/wails/transport.js" || p == "/wails/runtime.js" || p == "/wails/custom.js" || p == "/health")
		if !ok && !public {
			w.WriteHeader(401)
			return
		}
		if g.web {
			w.Header().Set("X-Frame-Options", "DENY")
			if p == "/wails/runtime" {
				// 仅允许服务调用与取消，拒绝客户端触发主机窗口、系统命令和事件广播。
				body, e := io.ReadAll(http.MaxBytesReader(w, r.Body, 8<<20))
				var req struct{ Object *int }
				if e != nil || r.Method != "POST" || json.Unmarshal(body, &req) != nil || req.Object == nil || (*req.Object != 0 && *req.Object != 10) {
					w.WriteHeader(403)
					return
				}
				r.Body = io.NopCloser(bytes.NewReader(body))
			}
			if r.Header.Get("Upgrade") != "" {
				if s == nil || (p != "/wails/events" && p != "/wails/stream/ws") {
					w.WriteHeader(403)
					return
				}
				closed := make(chan struct{})
				defer close(closed)
				w = trackedWriter{w, s.done, closed}
			}
		}
		next.ServeHTTP(w, r)
	})
}
