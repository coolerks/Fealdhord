package chat

import (
	"context"
	"crypto/rand"
	"errors"
	"io"
	"os"
	"path/filepath"

	"github.com/coolerks/Fealdhord/internal/localfs"
)

func copyWorkspaceFile(ctx context.Context, source *os.File, sourceInfo os.FileInfo, destination string) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	parent, name := filepath.Dir(destination), filepath.Base(destination)
	if err := os.MkdirAll(parent, 0o755); err != nil {
		return modelError("StorageError")
	}
	root, err := localfs.OpenDirectory(parent)
	if err != nil {
		return modelError("StorageError")
	}
	defer root.Close()

	original, err := root.Lstat(name)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return modelError("StorageError")
	}
	if original != nil && (!original.Mode().IsRegular() || os.SameFile(sourceInfo, original)) {
		return modelError("FileChanged")
	}
	temporary := ".fealdhord-export-" + rand.Text()
	file, err := root.OpenFile(temporary, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if err != nil {
		return modelError("StorageError")
	}
	defer root.Remove(temporary)
	if original != nil {
		err = file.Chmod(original.Mode().Perm())
	}
	if err == nil {
		_, err = io.Copy(file, source)
	}
	if err == nil {
		err = file.Sync()
	}
	closeErr := file.Close()
	if err != nil || closeErr != nil {
		return modelError("StorageError")
	}
	if err := ctx.Err(); err != nil {
		return err
	}

	current, err := root.Lstat(name)
	if original == nil {
		if !errors.Is(err, os.ErrNotExist) {
			return modelError("FileChanged")
		}
	} else if err != nil || !os.SameFile(original, current) ||
		original.Size() != current.Size() || !original.ModTime().Equal(current.ModTime()) {
		return modelError("FileChanged")
	}
	if err := root.Rename(temporary, name); err != nil {
		return modelError("StorageError")
	}
	return nil
}
