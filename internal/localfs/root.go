package localfs

import (
	"errors"
	"os"
	"path/filepath"
	"strings"
)

type directoryUnavailable struct{ cause error }

func (e directoryUnavailable) Error() string { return "DirectoryUnavailable" }
func (e directoryUnavailable) Unwrap() error { return e.cause }

// OpenDirectory verifies that the opened directory matches the checked path.
func OpenDirectory(directory string) (*os.Root, error) {
	info, err := os.Stat(directory)
	if err != nil || !info.IsDir() {
		return nil, directoryUnavailable{err}
	}
	root, err := os.OpenRoot(directory)
	if err != nil {
		return nil, directoryUnavailable{err}
	}
	actual, err := root.Stat(".")
	if err != nil || !os.SameFile(info, actual) {
		root.Close()
		return nil, directoryUnavailable{err}
	}
	return root, nil
}

// OpenCanonicalDirectory opens a path that was canonicalized when granted.
func OpenCanonicalDirectory(directory string) (*os.Root, error) {
	root, err := OpenDirectory(directory)
	if err != nil {
		return nil, err
	}
	real, err := filepath.EvalSymlinks(directory)
	if err == nil {
		if rel, relErr := filepath.Rel(directory, real); relErr == nil && rel == "." {
			info, checkErr := os.Lstat(directory)
			actual, statErr := root.Stat(".")
			if checkErr == nil && statErr == nil && os.SameFile(info, actual) {
				return root, nil
			}
		}
	}
	root.Close()
	return nil, directoryUnavailable{err}
}

// Each component is opened relative to its checked parent. An exchanged link
// cannot redirect the default output directory into another conversation.
func OpenOutputRoot(home, output string, create bool) (*os.Root, error) {
	relative, err := filepath.Rel(home, output)
	if err != nil || !filepath.IsLocal(relative) || relative == "." {
		return nil, errors.New("PathNotAllowed")
	}
	root, err := OpenDirectory(home)
	if err != nil {
		return nil, err
	}
	for _, part := range strings.Split(relative, string(filepath.Separator)) {
		info, err := root.Lstat(part)
		if errors.Is(err, os.ErrNotExist) && create {
			if createErr := root.Mkdir(part, 0700); createErr != nil && !errors.Is(createErr, os.ErrExist) {
				root.Close()
				return nil, errors.New("StorageError")
			}
			info, err = root.Lstat(part)
		}
		if err != nil || !info.IsDir() {
			root.Close()
			return nil, directoryUnavailable{err}
		}
		next, err := root.OpenRoot(part)
		root.Close()
		if err != nil {
			return nil, directoryUnavailable{err}
		}
		actual, err := next.Stat(".")
		if err != nil || !os.SameFile(info, actual) {
			next.Close()
			return nil, errors.New("PathNotAllowed")
		}
		root = next
	}
	return root, nil
}

func OpenRegularFile(root *os.Root, name string) (*os.File, error) {
	info, err := root.Stat(name)
	if err != nil || !info.Mode().IsRegular() {
		return nil, errors.New("FileUnavailable")
	}
	file, err := root.Open(name)
	if err != nil {
		return nil, errors.New("FileUnavailable")
	}
	actual, err := file.Stat()
	if err != nil || !actual.Mode().IsRegular() || !os.SameFile(info, actual) {
		file.Close()
		return nil, errors.New("FileUnavailable")
	}
	return file, nil
}
