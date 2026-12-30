//go:build server

package main

import (
	"github.com/coolerks/Fealdhord/internal/access"
	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/chat"
	"github.com/coolerks/Fealdhord/internal/library"
	"github.com/coolerks/Fealdhord/internal/media"
	"github.com/coolerks/Fealdhord/internal/notification"
	"github.com/coolerks/Fealdhord/internal/servercli"
	"github.com/coolerks/Fealdhord/internal/theme"
	"github.com/coolerks/Fealdhord/internal/transfer"
	"github.com/gin-gonic/gin"
	"github.com/wailsapp/wails/v3/pkg/application"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"
)

const webMode = true

func configureAccess(options *application.Options, g *access.Gate, files *http.Handler, mcpOAuth *http.Handler) func(*application.App) {
	options.Assets.Middleware = nil
	options.SingleInstance = nil

	gin.SetMode(gin.ReleaseMode)
	router := gin.New()
	router.SetTrustedProxies(nil)
	router.POST("/files/:action", func(c *gin.Context) { (*files).ServeHTTP(c.Writer, c.Request) })
	router.GET("/auth/mcp-oauth/callback", func(c *gin.Context) {
		if mcpOAuth == nil || *mcpOAuth == nil {
			http.Error(c.Writer, "Not Ready", http.StatusServiceUnavailable)
			return
		}
		(*mcpOAuth).ServeHTTP(c.Writer, c.Request)
	})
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

func prepareStartup(options *application.Options) (string, error) {
	cfg, err := servercli.Run(os.Args[1:], app.Version())
	if err != nil || cfg.Dir == "" {
		return "", err
	}
	// Wails 会再次读取这两个环境变量，统一为解析后的值以保证命令行优先。
	host := cfg.Host
	if strings.Contains(host, ":") {
		host = "[" + host + "]"
	}
	options.Server.Host = host
	options.Server.Port = cfg.Port
	if err = os.Setenv("WAILS_SERVER_HOST", host); err != nil {
		return "", err
	}
	if err = os.Setenv("WAILS_SERVER_PORT", strconv.Itoa(cfg.Port)); err != nil {
		return "", err
	}
	if cfg.Cert != "" {
		options.Server.TLS = &application.TLSOptions{CertFile: cfg.Cert, KeyFile: cfg.Key}
	}
	slog.Info("服务端配置已加载", "component", "server", "host", host, "port", cfg.Port, "tls", cfg.Cert != "")
	return cfg.Dir, nil
}
