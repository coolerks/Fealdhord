//go:build windows

package desktop

import (
	"errors"
	"os/exec"
	"path/filepath"
	"syscall"
)

func RevealInFileManager(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	clean := filepath.Clean(path)
	cmd := exec.Command("explorer.exe", "/select,"+clean)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Start()
}

func OpenPath(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	clean := filepath.Clean(path)
	cmd := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", clean)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Start()
}
