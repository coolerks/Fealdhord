//go:build !darwin && !windows

package desktop

import (
	"errors"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
)

func RevealInFileManager(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	clean := filepath.Clean(path)
	fileURI := (&url.URL{Scheme: "file", Path: clean}).String()
	// 优先使用 freedesktop FileManager1 在文件管理器中选中目标项，不可用时回退到打开其父目录。
	if err := exec.Command(
		"dbus-send", "--session", "--dest=org.freedesktop.FileManager1", "--type=method_call",
		"/org/freedesktop/FileManager1", "org.freedesktop.FileManager1.ShowItems",
		"array:string:"+fileURI, "string:",
	).Run(); err == nil {
		return nil
	}
	target := filepath.Dir(clean)
	if info, err := os.Stat(clean); err == nil && info.IsDir() {
		target = clean
	}
	return exec.Command("xdg-open", target).Start()
}

func OpenPath(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	return exec.Command("xdg-open", filepath.Clean(path)).Start()
}
