//go:build windows

package desktop

import (
	"errors"
	"path/filepath"
	"strings"

	"golang.org/x/sys/windows"
)

func shellExecute(file, params string) error {
	verbPtr, err := windows.UTF16PtrFromString("open")
	if err != nil {
		return err
	}
	filePtr, err := windows.UTF16PtrFromString(file)
	if err != nil {
		return err
	}
	var paramsPtr *uint16
	if params != "" {
		paramsPtr, err = windows.UTF16PtrFromString(params)
		if err != nil {
			return err
		}
	}
	return windows.ShellExecute(0, verbPtr, filePtr, paramsPtr, nil, windows.SW_SHOWNORMAL)
}

func RevealInFileManager(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	clean := filepath.Clean(path)
	if strings.ContainsAny(clean, "\"\r\n") {
		return errors.New("PathUnavailable")
	}
	// 通过 Unicode ShellExecuteW 传入 /select,"<path>"，避免 Go os/exec 把 /select, 一并包裹进引号，
	// 并保证包含中文或空格的路径能正常弹出并高亮选中目标项。
	return shellExecute("explorer.exe", `/select,"`+clean+`"`)
}

func OpenPath(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	clean := filepath.Clean(path)
	return shellExecute(clean, "")
}
