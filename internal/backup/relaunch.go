package backup

import (
	"fmt"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
)

// RelaunchCurrentApp 等待当前进程完全退出后重新启动折栈（Linux AppImage 优先使用 APPIMAGE 原始路径）。
func RelaunchCurrentApp(quitFunc func()) error {
	exe, err := resolveRelaunchExecutable()
	if err != nil {
		return fmt.Errorf("无法定位程序，请手动重启: %w", err)
	}
	return scheduleRelaunch(relaunchCommand(runtime.GOOS, exe, os.Getpid()), quitFunc)
}

func scheduleRelaunch(cmd *exec.Cmd, quitFunc func()) error {
	if err := cmd.Start(); err != nil {
		slog.Warn("安排自动重启失败，请手动重启折栈", "component", "backup", "error", err)
		return fmt.Errorf("安排重启失败，请手动重启折栈: %w", err)
	}
	go func() {
		if err := cmd.Wait(); err != nil {
			slog.Warn("等待退出或重启失败", "component", "backup", "error", err)
		}
	}()
	if quitFunc != nil {
		quitFunc()
	}
	return nil
}

func relaunchCommand(platform, exe string, pid int) *exec.Cmd {
	if platform == "windows" {
		// 等待进程句柄，超时或无法确认退出时不再启动第二个实例。
		cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", `$ErrorActionPreference='Stop'
$p=Get-Process -Id $env:FH_RESTART_PID -ErrorAction SilentlyContinue
if ($p -and !$p.WaitForExit(30000)) {exit 1}
Start-Process -FilePath $env:FH_RESTART_PATH`)
		cmd.Env = append(os.Environ(), "FH_RESTART_PID="+strconv.Itoa(pid), "FH_RESTART_PATH="+exe)
		return cmd
	}
	args := []string{exe}
	if platform == "darwin" {
		if idx := strings.Index(exe, ".app/Contents/MacOS/"); idx > 0 {
			args = []string{"open", "-n", exe[:idx+4]}
		}
	}
	return exec.Command("/bin/sh", append([]string{"-c", `pid=$1; shift
i=0
while kill -0 "$pid" 2>/dev/null; do
 [ "$i" -lt 60 ] || exit 1
 sleep 0.5 || exit 1
 i=$((i+1))
done
exec "$@"`, "fealdhord-restart", strconv.Itoa(pid)}, args...)...)
}

func resolveRelaunchExecutable() (string, error) {
	if runtime.GOOS == "linux" {
		if appImage := strings.TrimSpace(os.Getenv("APPIMAGE")); appImage != "" {
			info, err := os.Stat(appImage)
			if err != nil {
				return "", err
			}
			if !info.Mode().IsRegular() || info.Mode()&0111 == 0 {
				return "", fmt.Errorf("AppImage 不可执行")
			}
			return appImage, nil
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
