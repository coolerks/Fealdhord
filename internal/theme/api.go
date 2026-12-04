package theme

import (
	"context"
	"errors"
	"net/http"
	"strings"
)

type DesktopCallbacks struct {
	PickImportZip   func(ctx context.Context) (string, error)
	PickImportCSS   func(ctx context.Context) (string, error)
	PickExportZip   func(ctx context.Context, defaultFilename string) (string, error)
	OpenThemesDir   func(dir string) error
	OpenExternalURL func(rawURL string) error
}

// API 为前端提供 Wails 绑定与静态资源 HTTP 服务。
type API struct {
	service *Service
	desktop DesktopCallbacks
}

func NewAPI(service *Service, desktop DesktopCallbacks) *API {
	return &API{service: service, desktop: desktop}
}

func (a *API) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// Wails strips the registered route before invoking the service handler.
	if !strings.HasPrefix(r.URL.Path, "/themes/") {
		r = r.Clone(r.Context())
		r.URL.Path = "/themes/" + strings.TrimPrefix(r.URL.Path, "/")
		r.URL.RawPath = ""
	}
	a.service.ServeHTTP(w, r)
}

func (a *API) List() []Summary {
	return a.service.List()
}

func (a *API) Get(id string) (Detail, error) {
	return a.service.Get(id)
}

func (a *API) ActiveCSS(ctx context.Context) (ActiveCSS, error) {
	return a.service.ActiveCSS(ctx)
}

func (a *API) Apply(ctx context.Context, lightThemeID, darkThemeID, appearance string) (AppliedEvent, error) {
	return a.service.Apply(ctx, lightThemeID, darkThemeID, appearance, false)
}

func (a *API) ResetToDefault(ctx context.Context) error {
	return a.service.ResetToDefault(ctx)
}

func (a *API) Save(input SaveInput) (SaveResult, error) {
	return a.service.Save(input)
}

func (a *API) Delete(ctx context.Context, id string) error {
	return a.service.Delete(ctx, id)
}

func (a *API) Dir() string {
	return a.service.Dir()
}

func (a *API) OpenThemesDir() error {
	if a.desktop.OpenThemesDir == nil || a.service.Dir() == "" {
		return errors.New("当前环境不支持打开主题目录。")
	}
	return a.desktop.OpenThemesDir(a.service.Dir())
}

func (a *API) OpenURL(rawURL string) error {
	if err := ValidateURL(rawURL); err != nil {
		return err
	}
	if a.desktop.OpenExternalURL == nil {
		return errors.New("当前环境不支持打开外部链接。")
	}
	return a.desktop.OpenExternalURL(rawURL)
}

func (a *API) ExportZip(ctx context.Context, id string) (string, error) {
	if a.desktop.PickExportZip == nil {
		return "", errors.New("当前环境不支持导出对话框。")
	}
	dest, err := a.desktop.PickExportZip(ctx, strings.TrimPrefix(id, builtinIDPrefix)+".zip")
	if err != nil {
		return "", err
	}
	if dest == "" {
		return "", errors.New("Cancelled")
	}
	if err := a.service.ExportZip(id, dest); err != nil {
		return "", err
	}
	return dest, nil
}

func (a *API) PickZipFile(ctx context.Context) (string, error) {
	if a.desktop.PickImportZip == nil {
		return "", errors.New("当前环境不支持选择文件。")
	}
	path, err := a.desktop.PickImportZip(ctx)
	if err != nil {
		return "", err
	}
	if path == "" {
		return "", errors.New("Cancelled")
	}
	return path, nil
}

func (a *API) ImportZip(zipPath, conflictMode string) (ImportZipResult, error) {
	return a.service.ImportZip(zipPath, conflictMode)
}

func (a *API) PickCSSFile(ctx context.Context) (string, error) {
	if a.desktop.PickImportCSS == nil {
		return "", errors.New("当前环境不支持选择文件。")
	}
	path, err := a.desktop.PickImportCSS(ctx)
	if err != nil {
		return "", err
	}
	if path == "" {
		return "", errors.New("Cancelled")
	}
	return path, nil
}

func (a *API) ImportCSS(cssPath, name, mode, author, rawURL string) (Summary, error) {
	return a.service.ImportCSS(cssPath, name, mode, author, rawURL)
}
