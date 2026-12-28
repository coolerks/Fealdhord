package applog

import (
	"context"
	"errors"
	"os"
)

// DesktopHooks 注入桌面端原生目录选择、保存文件对话框与打开目录能力。
type DesktopHooks struct {
	PickFolder func(ctx context.Context, titleKey string) (string, error)
	SaveFile   func(ctx context.Context, titleKey, filename, filterKey, pattern string) (string, error)
	OpenPath   func(path string) error
}

// API 暴露给 Wails 前端的后端日志绑定服务。
type API struct {
	service *Service
	hooks   DesktopHooks
}

func NewAPI(service *Service, hooks DesktopHooks) *API {
	return &API{service: service, hooks: hooks}
}

func (a *API) DefaultDir() string {
	if a.service == nil {
		return ""
	}
	return a.service.DefaultDir()
}

func (a *API) PickDir(ctx context.Context) (string, error) {
	if a.hooks.PickFolder == nil {
		return "", errors.New("当前环境不支持选择文件夹")
	}
	dir, err := a.hooks.PickFolder(ctx, "logView_folder")
	if err != nil || dir == "" {
		return dir, err
	}
	if err := checkDirectory(dir); err != nil {
		return "", errors.New("所选日志文件夹不可写，请选择其他文件夹")
	}
	return dir, nil
}

func checkDirectory(dir string) error {
	file, err := os.CreateTemp(dir, ".fealdhord-log-check-*")
	if err != nil {
		return err
	}
	return errors.Join(file.Close(), os.Remove(file.Name()))
}

func (a *API) StorageStatus() StorageStatus {
	if a.service == nil {
		return StorageStatus{State: "unavailable"}
	}
	return a.service.StorageStatus()
}

func (a *API) OpenDir(_ context.Context) error {
	if a.service == nil || a.hooks.OpenPath == nil {
		return errors.New("无法打开日志文件夹")
	}
	dir := a.service.ActiveDir()
	if dir == "" {
		return errors.New("未配置日志文件夹")
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	return a.hooks.OpenPath(dir)
}

func (a *API) Recent(level string) []Entry {
	if a.service == nil {
		return []Entry{}
	}
	return a.service.Recent(level)
}

func (a *API) AvailableDates(ctx context.Context) ([]DateOption, error) {
	if a.service == nil {
		return []DateOption{}, nil
	}
	return a.service.AvailableDates(ctx)
}

func (a *API) QueryRange(ctx context.Context, query RangeQuery) (RangeResult, error) {
	if a.service == nil {
		return RangeResult{Entries: []Entry{}}, nil
	}
	return a.service.QueryRange(ctx, query)
}

func (a *API) ExportRange(ctx context.Context, query RangeQuery) (ExportResult, error) {
	if a.service == nil {
		return ExportResult{}, errors.New("日志服务未初始化")
	}
	if _, _, _, _, _, err := a.service.validateRangeQuery(query); err != nil {
		return ExportResult{}, err
	}
	if a.hooks.SaveFile == nil {
		return ExportResult{}, errors.New("当前环境不支持导出文件")
	}
	filename := defaultExportFilename(query, a.service.now())
	path, err := a.hooks.SaveFile(ctx, "logView_export", filename, "dialog_log", "*.log")
	if err != nil {
		return ExportResult{}, err
	}
	if path == "" {
		return ExportResult{Cancelled: true}, nil
	}
	count, err := a.service.WriteExportFile(path, query)
	if err != nil {
		return ExportResult{}, err
	}
	return ExportResult{Path: path, Count: count}, nil
}
