package library

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"strings"

	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
)

type exportHooks struct {
	chooseSavePath func(ctx context.Context, title, filename, filterName, filterPattern string) (string, error)
	fetcher        netpolicy.Fetcher
}

//wails:ignore
func (s *Service) SetExportHooks(
	chooseSavePath func(ctx context.Context, title, filename, filterName, filterPattern string) (string, error),
	fetcher netpolicy.Fetcher,
) {
	s.exportHooks = exportHooks{chooseSavePath: chooseSavePath, fetcher: fetcher}
}

type SaveExportFileRequest struct {
	Title         string `json:"title"`
	Filename      string `json:"filename"`
	FilterName    string `json:"filter_name"`
	FilterPattern string `json:"filter_pattern"`
	Content       string `json:"content"`
}

type SaveExportFileData struct {
	Path      string `json:"path"`
	Cancelled bool   `json:"cancelled,omitempty"`
}

type SaveExportFileResult struct {
	OK        bool                `json:"ok"`
	Data      *SaveExportFileData `json:"data,omitempty"`
	Error     *app.AppError       `json:"error,omitempty"`
	RequestID string              `json:"request_id"`
}

func (s *Service) SaveExportFile(ctx context.Context, request SaveExportFileRequest) SaveExportFileResult {
	result := SaveExportFileResult{RequestID: rand.Text()}
	if s.exportHooks.chooseSavePath == nil {
		result.Error = &app.AppError{Code: "Unavailable", Message: "当前环境不支持保存文件对话框。"}
		return result
	}
	if len(request.Content) > 64<<20 {
		result.Error = &app.AppError{Code: "ValidationError", Message: "导出内容过大。"}
		return result
	}
	title := strings.TrimSpace(request.Title)
	if title == "" {
		title = "导出文件"
	}
	filename := strings.TrimSpace(request.Filename)
	if filename == "" {
		filename = "export.md"
	}
	path, err := s.exportHooks.chooseSavePath(ctx, title, filename, request.FilterName, request.FilterPattern)
	if err != nil {
		if errors.Is(err, context.Canceled) {
			result.OK = true
			result.Data = &SaveExportFileData{Cancelled: true}
			return result
		}
		result.Error = &app.AppError{Code: "ExportError", Message: "选择保存位置失败，请重试。", Retryable: true}
		return result
	}
	if strings.TrimSpace(path) == "" {
		result.OK = true
		result.Data = &SaveExportFileData{Cancelled: true}
		return result
	}
	if err := os.WriteFile(path, []byte(request.Content), 0o600); err != nil {
		slog.ErrorContext(ctx, "写入导出文件失败", "component", "library", "error", err)
		result.Error = &app.AppError{Code: "ExportError", Message: "写入导出文件失败，请检查目标目录权限。", Retryable: true}
		return result
	}
	slog.InfoContext(ctx, "导出文件成功", "component", "library", "bytes", len(request.Content))
	result.OK = true
	result.Data = &SaveExportFileData{Path: path}
	return result
}

type FetchImageDataURIRequest struct {
	URL string `json:"url"`
}

type FetchImageDataURIData struct {
	DataURI string `json:"data_uri"`
}

type FetchImageDataURIResult struct {
	OK        bool                   `json:"ok"`
	Data      *FetchImageDataURIData `json:"data,omitempty"`
	Error     *app.AppError          `json:"error,omitempty"`
	RequestID string                 `json:"request_id"`
}

func (s *Service) FetchImageDataURI(ctx context.Context, request FetchImageDataURIRequest) FetchImageDataURIResult {
	result := FetchImageDataURIResult{RequestID: rand.Text()}
	if s.exportHooks.fetcher == nil {
		result.Error = &app.AppError{Code: "Unavailable", Message: "网络抓取服务不可用。"}
		return result
	}
	rawURL := strings.TrimSpace(request.URL)
	if rawURL == "" || len(rawURL) > 8192 {
		result.Error = &app.AppError{Code: "ValidationError", Message: "图片链接无效。"}
		return result
	}
	resp, err := s.exportHooks.fetcher.Fetch(ctx, rawURL, netpolicy.Request{
		MaxBytes: 8 << 20,
		Accept:   "image/*,*/*;q=0.5",
	})
	if err != nil {
		result.Error = &app.AppError{Code: "NetworkError", Message: "无法下载图片。", Retryable: true}
		return result
	}
	mime := strings.TrimSpace(strings.Split(resp.Header.Get("Content-Type"), ";")[0])
	if !strings.HasPrefix(mime, "image/") {
		mime = http.DetectContentType(resp.Body)
	}
	if !strings.HasPrefix(mime, "image/") {
		result.Error = &app.AppError{Code: "ValidationError", Message: "目标资源不是有效图片。"}
		return result
	}
	dataURI := "data:" + mime + ";base64," + base64.StdEncoding.EncodeToString(resp.Body)
	result.OK = true
	result.Data = &FetchImageDataURIData{DataURI: dataURI}
	return result
}
