//go:build server

package main

import (
	"github.com/coolerks/Fealdhord/internal/access"
	"github.com/coolerks/Fealdhord/internal/chat"
	"github.com/coolerks/Fealdhord/internal/library"
	"github.com/coolerks/Fealdhord/internal/media"
	"github.com/coolerks/Fealdhord/internal/notification"
	"github.com/coolerks/Fealdhord/internal/theme"
	"github.com/coolerks/Fealdhord/internal/transfer"
	"github.com/gin-gonic/gin"
	"github.com/wailsapp/wails/v3/pkg/application"
	"log/slog"
	"net/http"
	"os"
	"strings"
)

const webMode = true

func configureAccess(options *application.Options, g *access.Gate, files *http.Handler) func(*application.App) {
	options.Assets.Middleware = nil
	options.SingleInstance = nil
	options.Server.Host = "127.0.0.1"
	gin.SetMode(gin.ReleaseMode)
	router := gin.New()
	router.SetTrustedProxies(nil)
	router.POST("/files/:action", func(c *gin.Context) { (*files).ServeHTTP(c.Writer, c.Request) })
	router.POST("/auth/:action", gin.WrapF(g.Auth))
	return func(app *application.App) {
		installer, ok := any(app).(interface {
			SetServerGuard(func(http.Handler) http.Handler, func(any, string) bool)
		})
		if !ok {
			slog.Error("服务端缺少鉴权入口，请使用 scripts/build-server.sh 构建", "component", "access")
			os.Exit(1)
		}
		installer.SetServerGuard(func(next http.Handler) http.Handler {
			guarded := g.Guard(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if strings.HasPrefix(r.URL.Path, "/files/") {
					router.ServeHTTP(w, r)
					return
				}
				next.ServeHTTP(w, r)
			}))
			return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if strings.HasPrefix(r.URL.Path, "/auth/") {
					router.ServeHTTP(w, r)
					return
				}
				guarded.ServeHTTP(w, r)
			})
		}, allowWebMethod)
	}
}

func allowWebMethod(service any, method string) bool {
	switch service.(type) {
	case *library.Service:
		return method != "SaveExportFile" && method != "SetExportHooks"
	case *media.API:
		return method != "CopyInlineImage"
	case *transfer.API:
		return method == "ImportOPML" || method == "Discard"
	case *chat.API:
		switch method {
		case "List", "Groups", "Messages", "Create", "CreateWithContext", "ListContextConversations", "Model", "Send", "Cancel", "ActiveConversationIDs", "Rename", "SetPinned", "SetArchived", "Archived", "Delete", "Branch":
			return true
		}
		return false
	case *theme.API:
		switch method {
		case "List", "Get", "ActiveCSS", "Apply", "ResetToDefault":
			return true
		}
		return false
	case *notification.API:
		switch method {
		case "ListInbox", "GetInboxStats", "CreateInboxItem", "ResolveInboxByID", "ResolveInboxByDedupeKey", "MarkInboxRead", "MarkAllInboxRead", "DeleteInboxItem", "ClearReadInbox":
			return true
		}
		return false
	}
	return true
}
