package transfer

import (
	"crypto/rand"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
)

// WebFiles 不接受服务器路径，预览与桌面复用同一份事务计划。
func WebFiles(s *Service) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" || r.Header.Get("X-Fealdhord") != "1" {
			w.WriteHeader(403)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		switch r.URL.Path {
		case "/files/preview":
			b, e := io.ReadAll(http.MaxBytesReader(w, r.Body, maxFileBytes))
			if e != nil {
				w.WriteHeader(413)
				return
			}
			result := s.previewBytes(r.Context(), b, rand.Text(), "subscriptions.opml")
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(result)
		case "/files/export":
			if s.repository == nil {
				w.WriteHeader(503)
				return
			}
			snapshot, e := s.repository.OPMLSnapshot(r.Context())
			if e != nil {
				w.WriteHeader(500)
				return
			}
			b, e := encodeOPML(r.Context(), snapshot)
			if e != nil {
				w.WriteHeader(500)
				return
			}
			w.Header().Set("Content-Type", "application/xml")
			w.Header().Set("Content-Disposition", "attachment; filename=Fealdhord.opml")
			w.Write(b)
			slog.InfoContext(r.Context(), "Web OPML 导出完成", "component", "transfer", "bytes", len(b))
		default:
			w.WriteHeader(404)
		}
	})
}
