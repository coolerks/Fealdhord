//go:build !server

package main

import (
	"github.com/coolerks/Fealdhord/internal/access"
	"github.com/coolerks/Fealdhord/internal/desktop"
	"github.com/wailsapp/wails/v3/pkg/application"
	"net/http"
	"os"
	"path/filepath"
)

const webMode = false

func configureAccess(options *application.Options, g *access.Gate, files *http.Handler, _ *http.Handler) func(*application.App) {
	options.Assets.Middleware = func(next http.Handler) http.Handler { return g.Guard(desktop.GuardRuntime(next)) }
	return func(app *application.App) { app.RegisterService(application.NewService(desktop.NewNotifier())) }
}

func prepareStartup(_ *application.Options) (string, error) {
	dir, err := os.UserConfigDir()
	return filepath.Join(dir, "Fealdhord"), err
}
