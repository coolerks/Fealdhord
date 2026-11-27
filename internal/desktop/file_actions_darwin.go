//go:build darwin

package desktop

import (
	"errors"
	"os/exec"
)

func RevealInFileManager(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	return exec.Command("open", "-R", path).Start()
}

func OpenPath(path string) error {
	if path == "" {
		return errors.New("PathUnavailable")
	}
	return exec.Command("open", path).Start()
}
