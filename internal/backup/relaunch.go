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

// RelaunchCurrentApp 等待当前进程完全退出后重新启动折栈（Linux AppImage 优先使用 APPIMAGE 原始路径）。
func RelaunchCurrentApp(quitFunc func()) error {
	exe, err := resolveRelaunchExecutable()
	if err != nil {
		slog.Error("无法定位当前可执行文件，请手动重启折栈", "component", "backup", "error", err)
		if quitFunc != nil {
			quitFunc()
		}
		return err
	}
	pid := os.Getpid()
	var startErr error
	switch runtime.GOOS {
	case "darwin":
		target := exe
		if idx := strings.Index(exe, ".app/Contents/MacOS/"); idx > 0 {
			target = exe[:idx+4]
		}
		script := fmt.Sprintf("i=0; while kill -0 %d 2>/dev/null && [ $i -lt 30 ]; do sleep 0.5; i=$((i+1)); done; open -n %q", pid, target)
		startErr = exec.Command("/bin/sh", "-c", script).Start()
	case "windows":
		scriptFile, err := os.CreateTemp("", "fealdhord-restore-relaunch-*.bat")
		if err != nil {
			startErr = err
		} else {
			path := scriptFile.Name()
			content := fmt.Sprintf(
				"@echo off\r\nsetlocal\r\nset /a count=0\r\n:wait\r\ntasklist /FI \"PID eq %d\" 2>NUL | find /I \"%d\" >NUL\r\nif errorlevel 1 goto launch\r\nset /a count+=1\r\nif %%count%% GEQ 30 goto launch\r\ntimeout /t 1 /nobreak >nul\r\ngoto wait\r\n:launch\r\nstart \"\" \"%s\"\r\ndel \"%%~f0\"\r\n",
				pid, pid, exe,
			)
			_, writeErr := scriptFile.WriteString(content)
			closeErr := scriptFile.Close()
			if writeErr != nil {
				startErr = writeErr
			} else if closeErr != nil {
				startErr = closeErr
			} else {
				startErr = exec.Command("cmd.exe", "/C", path).Start()
			}
		}
	default:
		script := fmt.Sprintf("i=0; while kill -0 %d 2>/dev/null && [ $i -lt 30 ]; do sleep 0.5; i=$((i+1)); done; %q >/dev/null 2>&1 &", pid, exe)
		startErr = exec.Command("/bin/sh", "-c", script).Start()
	}
	if startErr != nil {
		slog.Warn("安排自动重启失败，请手动重启折栈", "component", "backup", "error", startErr)
	}
	if quitFunc != nil {
		quitFunc()
	}
	return startErr
}

func resolveRelaunchExecutable() (string, error) {
	if runtime.GOOS == "linux" {
		if appImage := strings.TrimSpace(os.Getenv("APPIMAGE")); appImage != "" {
			if _, err := os.Stat(appImage); err == nil {
				return appImage, nil
			}
		}
	}
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	if resolved, err := filepath.EvalSymlinks(exe); err == nil {
		exe = resolved
	}
	return exe, nil
}
