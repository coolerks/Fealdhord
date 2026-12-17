package updater

import (
	"archive/zip"
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
)

// CanSelfReplace 判断当前平台与安装形态是否支持应用内自动替换并重启。
func CanSelfReplace(goos, installKind string) bool {
	kind := strings.ToLower(strings.TrimSpace(installKind))
	switch goos {
	case "windows":
		return kind == "portable"
	case "darwin":
		// macOS 下无论最初通过 dmg、pkg 还是 app.zip 安装，运行体均为 .app 目录，均可自动替换并重启。
		return kind == "app_bundle" || kind == "dmg" || kind == "pkg" || kind == ""
	case "linux":
		return kind == "appimage"
	default:
		return false
	}
}

// CleanupStaleBinary 清理 Windows 免安装版上次更新遗留的 .old 文件。
func CleanupStaleBinary() {
	if runtime.GOOS != "windows" {
		return
	}
	exe, err := os.Executable()
	if err != nil {
		return
	}
	oldPath := exe + ".old"
	if err := os.Remove(oldPath); err == nil {
		slog.Debug("已清理上次更新遗留的旧可执行文件", "component", "updater", "path", oldPath)
	}
}

func applyDownloaded(_ context.Context, downloadedPath, installKind string, quitFunc func()) (ApplyResult, error) {
	if downloadedPath == "" {
		return ApplyResult{}, ErrNotDownloaded
	}
	if _, err := os.Stat(downloadedPath); err != nil {
		return ApplyResult{}, fmt.Errorf("未找到已下载的安装包: %w", err)
	}

	kind := strings.ToLower(strings.TrimSpace(installKind))
	switch runtime.GOOS {
	case "windows":
		if kind == "portable" {
			return applyWindowsPortable(downloadedPath, quitFunc)
		}
		if err := openWithSystem(downloadedPath); err != nil {
			_ = openWithSystem(filepath.Dir(downloadedPath))
			return ApplyResult{
				Mode:     "opened_folder",
				Message:  "已打开安装包所在目录，请退出折栈后手动运行安装程序完成更新。",
				FilePath: downloadedPath,
			}, nil
		}
		// 主动退出当前进程以释放 Fealdhord.exe 文件锁与数据库，避免覆盖安装失败。
		if quitFunc != nil {
			go quitFunc()
		}
		return ApplyResult{
			Mode:     "opened_installer",
			Message:  "已启动安装程序并正在退出当前窗口，请按向导完成更新。",
			FilePath: downloadedPath,
		}, nil

	case "darwin":
		if CanSelfReplace("darwin", kind) && strings.HasSuffix(strings.ToLower(downloadedPath), ".zip") {
			res, err := applyDarwinAppBundle(downloadedPath, quitFunc)
			if err == nil {
				return res, nil
			}
			slog.Warn("macOS 自动替换 .app 失败，降级为打开安装包目录", "component", "updater", "error", err)
		}
		if err := openWithSystem(downloadedPath); err != nil {
			_ = openWithSystem(filepath.Dir(downloadedPath))
			return ApplyResult{
				Mode:     "opened_folder",
				Message:  "已打开安装包所在目录，请手动完成安装。",
				FilePath: downloadedPath,
			}, nil
		}
		if quitFunc != nil {
			go quitFunc()
		}
		return ApplyResult{
			Mode:     "opened_installer",
			Message:  "已打开更新安装包并正在退出当前窗口，请按提示完成更新。",
			FilePath: downloadedPath,
		}, nil

	case "linux":
		if kind == "appimage" {
			res, err := applyLinuxAppImage(downloadedPath, quitFunc)
			if err == nil {
				return res, nil
			}
			slog.Warn("Linux AppImage 自动替换失败，降级为打开安装包目录", "component", "updater", "error", err)
		}
		_ = openWithSystem(filepath.Dir(downloadedPath))
		cmdHint := linuxPackageCommandHint(downloadedPath, kind)
		if cmdHint != "" {
			return ApplyResult{
				Mode:     "manual_command",
				Message:  "检测到当前为系统包安装形态，请在终端执行升级命令或使用系统软件安装器更新。",
				FilePath: downloadedPath,
				Command:  cmdHint,
			}, nil
		}
		return ApplyResult{
			Mode:     "opened_folder",
			Message:  "已打开更新包所在目录，请手动解压或安装。",
			FilePath: downloadedPath,
		}, nil
	}

	return ApplyResult{
		Mode:     "opened_folder",
		Message:  "更新包已就绪，请手动完成安装。",
		FilePath: downloadedPath,
	}, nil
}

func linuxPackageCommandHint(filePath, kind string) string {
	lower := strings.ToLower(filePath)
	switch {
	case kind == "deb" || strings.HasSuffix(lower, ".deb"):
		return fmt.Sprintf("sudo apt install -y %q", filePath)
	case kind == "rpm" || strings.HasSuffix(lower, ".rpm"):
		return fmt.Sprintf("sudo rpm -Uvh %q", filePath)
	case kind == "arch" || strings.HasSuffix(lower, ".pkg.tar.zst"):
		return fmt.Sprintf("sudo pacman -U %q", filePath)
	default:
		return ""
	}
}

func applyWindowsPortable(downloadedPath string, quitFunc func()) (ApplyResult, error) {
	exePath, err := os.Executable()
	if err != nil {
		return ApplyResult{}, err
	}
	exePath, err = filepath.EvalSymlinks(exePath)
	if err != nil {
		return ApplyResult{}, err
	}

	newExePath := downloadedPath
	if strings.HasSuffix(strings.ToLower(downloadedPath), ".zip") {
		extracted, extractErr := extractWindowsExeFromZip(downloadedPath, filepath.Dir(downloadedPath))
		if extractErr != nil {
			return ApplyResult{}, extractErr
		}
		newExePath = extracted
	}

	oldPath := exePath + ".old"
	_ = os.Remove(oldPath)
	if err := os.Rename(exePath, oldPath); err != nil {
		return ApplyResult{}, fmt.Errorf("重命名当前可执行文件失败: %w", err)
	}
	if err := copyFileAtomic(newExePath, exePath, 0o755); err != nil {
		_ = os.Rename(oldPath, exePath)
		return ApplyResult{}, fmt.Errorf("写入新版本可执行文件失败: %w", err)
	}

	// 等待旧进程完全退出释放单实例互斥锁与数据库后，再拉起新版本可执行文件。
	if err := scheduleWindowsRelaunch(os.Getpid(), exePath); err != nil {
		return ApplyResult{}, fmt.Errorf("启动新版本失败: %w", err)
	}
	if quitFunc != nil {
		go quitFunc()
	}
	return ApplyResult{
		Mode:     "restarting",
		Message:  "已替换为新版本，正在重启折栈…",
		FilePath: exePath,
	}, nil
}

func scheduleWindowsRelaunch(pid int, exePath string) error {
	scriptFile, err := os.CreateTemp("", "fealdhord-relaunch-*.bat")
	if err != nil {
		return err
	}
	scriptPath := scriptFile.Name()
	escapedExe := strings.ReplaceAll(exePath, "%", "%%")
	script := fmt.Sprintf(`@echo off
setlocal
set /a tries=0
:waitloop
tasklist /FI "PID eq %d" 2>nul | find "%d" >nul
if errorlevel 1 goto launch
set /a tries+=1
if %%tries%% GEQ 50 goto launch
ping -n 2 127.0.0.1 >nul
goto waitloop
:launch
start "" "%s"
del "%%~f0" >nul 2>&1
`, pid, pid, escapedExe)
	if _, err := scriptFile.WriteString(script); err != nil {
		_ = scriptFile.Close()
		_ = os.Remove(scriptPath)
		return err
	}
	_ = scriptFile.Close()
	return exec.Command("cmd.exe", "/C", scriptPath).Start()
}

func extractWindowsExeFromZip(zipPath, destDir string) (string, error) {
	r, err := zip.OpenReader(zipPath)
	if err != nil {
		return "", err
	}
	defer r.Close()

	for _, f := range r.File {
		if f.FileInfo().IsDir() {
			continue
		}
		if strings.HasSuffix(strings.ToLower(f.Name), ".exe") {
			outPath := filepath.Join(destDir, filepath.Base(f.Name))
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			out, err := os.OpenFile(outPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o755)
			if err != nil {
				_ = rc.Close()
				return "", err
			}
			_, copyErr := io.Copy(out, rc)
			closeErr1 := out.Close()
			closeErr2 := rc.Close()
			if copyErr != nil {
				return "", copyErr
			}
			if closeErr1 != nil {
				return "", closeErr1
			}
			if closeErr2 != nil {
				return "", closeErr2
			}
			return outPath, nil
		}
	}
	return "", errors.New("压缩包中未找到 .exe 可执行文件")
}

func applyDarwinAppBundle(zipPath string, quitFunc func()) (ApplyResult, error) {
	exePath, err := os.Executable()
	if err != nil {
		return ApplyResult{}, err
	}
	exePath, err = filepath.EvalSymlinks(exePath)
	if err != nil {
		return ApplyResult{}, err
	}
	appBundle := findDarwinAppBundle(exePath)
	if appBundle == "" {
		return ApplyResult{}, errors.New("当前进程未运行在 .app 包中")
	}

	parentDir := filepath.Dir(appBundle)
	probeFile := filepath.Join(parentDir, ".fealdhord-update-probe")
	if err := os.WriteFile(probeFile, []byte("ok"), 0o600); err != nil {
		return ApplyResult{}, fmt.Errorf("应用目录无写权限: %w", err)
	}
	_ = os.Remove(probeFile)

	stageDir, err := os.MkdirTemp(filepath.Dir(zipPath), "fealdhord-app-stage-*")
	if err != nil {
		return ApplyResult{}, err
	}
	if err := unzipSecure(zipPath, stageDir); err != nil {
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}
	newApp, err := findExtractedApp(stageDir)
	if err != nil {
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}

	scriptFile, err := os.CreateTemp("", "fealdhord-update-*.sh")
	if err != nil {
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}
	scriptPath := scriptFile.Name()
	script := fmt.Sprintf(`#!/bin/sh
set -e
PID=%s
TARGET=%s
NEW_APP=%s
STAGE=%s
i=0
while kill -0 "$PID" 2>/dev/null; do
  i=$((i + 1))
  if [ "$i" -gt 150 ]; then break; fi
  sleep 0.2
done
rm -rf "$TARGET"
mv "$NEW_APP" "$TARGET"
rm -rf "$STAGE"
open -a "$TARGET"
rm -f "$0"
`, strconv.Itoa(os.Getpid()), shellQuote(appBundle), shellQuote(newApp), shellQuote(stageDir))

	if _, err := scriptFile.WriteString(script); err != nil {
		_ = scriptFile.Close()
		_ = os.Remove(scriptPath)
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}
	_ = scriptFile.Close()
	if err := os.Chmod(scriptPath, 0o700); err != nil {
		_ = os.Remove(scriptPath)
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}

	if err := exec.Command("/bin/sh", scriptPath).Start(); err != nil {
		_ = os.Remove(scriptPath)
		_ = os.RemoveAll(stageDir)
		return ApplyResult{}, err
	}
	if quitFunc != nil {
		go quitFunc()
	}
	return ApplyResult{
		Mode:     "restarting",
		Message:  "更新已就绪，正在自动替换并重启折栈…",
		FilePath: appBundle,
	}, nil
}

func applyLinuxAppImage(downloadedPath string, quitFunc func()) (ApplyResult, error) {
	target := strings.TrimSpace(os.Getenv("APPIMAGE"))
	if target == "" {
		return ApplyResult{}, errors.New("未检测到 APPIMAGE 环境变量")
	}
	if err := os.Chmod(downloadedPath, 0o755); err != nil {
		return ApplyResult{}, err
	}
	if err := copyFileAtomic(downloadedPath, target, 0o755); err != nil {
		return ApplyResult{}, err
	}
	if err := schedulePosixRelaunch(os.Getpid(), target); err != nil {
		return ApplyResult{}, err
	}
	if quitFunc != nil {
		go quitFunc()
	}
	return ApplyResult{
		Mode:     "restarting",
		Message:  "已替换 AppImage，正在重启折栈…",
		FilePath: target,
	}, nil
}

func schedulePosixRelaunch(pid int, target string) error {
	scriptFile, err := os.CreateTemp("", "fealdhord-relaunch-*.sh")
	if err != nil {
		return err
	}
	scriptPath := scriptFile.Name()
	script := fmt.Sprintf(`#!/bin/sh
PID=%d
TARGET=%s
i=0
while kill -0 "$PID" 2>/dev/null; do
  i=$((i + 1))
  if [ "$i" -gt 150 ]; then break; fi
  sleep 0.2
done
"$TARGET" >/dev/null 2>&1 &
rm -f "$0"
`, pid, shellQuote(target))
	if _, err := scriptFile.WriteString(script); err != nil {
		_ = scriptFile.Close()
		_ = os.Remove(scriptPath)
		return err
	}
	_ = scriptFile.Close()
	if err := os.Chmod(scriptPath, 0o700); err != nil {
		_ = os.Remove(scriptPath)
		return err
	}
	return exec.Command("/bin/sh", scriptPath).Start()
}

func findDarwinAppBundle(exePath string) string {
	dir := filepath.Dir(exePath)
	for i := 0; i < 6; i++ {
		if strings.HasSuffix(dir, ".app") {
			return dir
		}
		next := filepath.Dir(dir)
		if next == dir {
			break
		}
		dir = next
	}
	return ""
}

func findExtractedApp(stageDir string) (string, error) {
	entries, err := os.ReadDir(stageDir)
	if err != nil {
		return "", err
	}
	for _, entry := range entries {
		if entry.IsDir() && strings.HasSuffix(entry.Name(), ".app") {
			return filepath.Join(stageDir, entry.Name()), nil
		}
	}
	return "", errors.New("更新压缩包中未找到 .app 应用目录")
}

func unzipSecure(zipPath, destDir string) error {
	r, err := zip.OpenReader(zipPath)
	if err != nil {
		return err
	}
	defer r.Close()

	cleanDest := filepath.Clean(destDir) + string(os.PathSeparator)
	for _, f := range r.File {
		target := filepath.Join(destDir, f.Name)
		if !strings.HasPrefix(filepath.Clean(target)+string(os.PathSeparator), cleanDest) && filepath.Clean(target) != filepath.Clean(destDir) {
			return fmt.Errorf("压缩包包含非法路径: %s", f.Name)
		}
		if f.FileInfo().IsDir() {
			if err := os.MkdirAll(target, f.Mode()); err != nil {
				return err
			}
			continue
		}
		if f.Mode()&os.ModeSymlink != 0 {
			rc, err := f.Open()
			if err != nil {
				return err
			}
			linkBytes, err := io.ReadAll(rc)
			_ = rc.Close()
			if err != nil {
				return err
			}
			if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
				return err
			}
			if err := os.Symlink(string(linkBytes), target); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		rc, err := f.Open()
		if err != nil {
			return err
		}
		out, err := os.OpenFile(target, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, f.Mode())
		if err != nil {
			_ = rc.Close()
			return err
		}
		_, copyErr := io.Copy(out, rc)
		closeErr1 := out.Close()
		closeErr2 := rc.Close()
		if copyErr != nil {
			return copyErr
		}
		if closeErr1 != nil {
			return closeErr1
		}
		if closeErr2 != nil {
			return closeErr2
		}
	}
	return nil
}

func copyFileAtomic(src, dst string, mode os.FileMode) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	tmp := dst + ".tmp"
	out, err := os.OpenFile(tmp, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, mode)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		_ = out.Close()
		_ = os.Remove(tmp)
		return err
	}
	if err := out.Close(); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return os.Rename(tmp, dst)
}

func openWithSystem(target string) error {
	switch runtime.GOOS {
	case "darwin":
		return exec.Command("open", target).Start()
	case "windows":
		return exec.Command("rundll32", "url.dll,FileProtocolHandler", target).Start()
	default:
		return exec.Command("xdg-open", target).Start()
	}
}

func shellQuote(s string) string {
	return "'" + strings.ReplaceAll(s, "'", `'\''`) + "'"
}
