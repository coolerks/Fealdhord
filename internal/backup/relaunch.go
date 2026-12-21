package backup

import (
	"fmt"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

// RelaunchCurrentApp 延迟短暂时间后重新启动当前折栈应用并退出旧进程（用于恢复后彻底重载）。
func RelaunchCurrentApp(quitFunc func()) {
	exe, err := os.Executable()
	if err != nil {
		slog.Error("无法定位当前可执行文件，请手动重启折栈", "component", "backup", "error", err)
		if quitFunc != nil {
			quitFunc()
		}
		return
	}
	if resolved, err := filepath.EvalSymlinks(exe); err == nil {
		exe = resolved
	}
	switch runtime.GOOS {
	case "darwin":
		target := exe
		if idx := strings.Index(exe, ".app/Contents/MacOS/"); idx > 0 {
			target = exe[:idx+4]
		}
		script := fmt.Sprintf("sleep 1; open -n %q", target)
		if err := exec.Command("/bin/sh", "-c", script).Start(); err != nil {
			slog.Warn("启动 macOS 重启脚本失败", "component", "backup", "error", err)
		}
	case "windows":
		scriptFile, err := os.CreateTemp("", "fealdhord-restore-relaunch-*.bat")
		if err == nil {
			path := scriptFile.Name()
			content := fmt.Sprintf("@echo off\r\ntimeout /t 2 /nobreak >nul\r\nstart \"\" \"%s\"\r\ndel \"%%~f0\"\r\n", exe)
			_, _ = scriptFile.WriteString(content)
			_ = scriptFile.Close()
			if err := exec.Command("cmd.exe", "/C", path).Start(); err != nil {
				slog.Warn("启动 Windows 重启脚本失败", "component", "backup", "error", err)
			}
		}
	default:
		script := fmt.Sprintf("sleep 1; %q >/dev/null 2>&1 &", exe)
		if err := exec.Command("/bin/sh", "-c", script).Start(); err != nil {
			slog.Warn("启动 Linux 重启脚本失败", "component", "backup", "error", err)
		}
	}
	if quitFunc != nil {
		quitFunc()
	}
}
