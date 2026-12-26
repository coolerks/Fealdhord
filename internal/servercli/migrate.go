package servercli

import (
	"errors"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

// 只向新目录复制，保留原目录供回退，避免把符号链接指向的主机文件带入目标。
func migrate(src, dst string) error {
	if dst == "" {
		return errors.New("请提供 --to")
	}
	src, err := filepath.EvalSymlinks(src)
	if err != nil {
		return err
	}
	dst, err = filepath.Abs(dst)
	if err != nil {
		return err
	}
	parent, err := filepath.EvalSymlinks(filepath.Dir(dst))
	if err != nil {
		return err
	}
	dst = filepath.Join(parent, filepath.Base(dst))
	rel, err := filepath.Rel(src, dst)
	if err == nil && filepath.IsLocal(rel) {
		return errors.New("目标不能在源目录内")
	}
	if _, err = os.Lstat(dst); !errors.Is(err, os.ErrNotExist) {
		return errors.New("迁移目标已存在或不可访问")
	}
	tmp, err := os.MkdirTemp(parent, ".fealdhord-migrate-*")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	err = fs.WalkDir(os.DirFS(src), ".", func(name string, d fs.DirEntry, e error) error {
		if e != nil {
			return e
		}
		if name == "." || name == "fealdhord.db.lock" {
			return nil
		}
		dest := filepath.Join(tmp, filepath.FromSlash(name))
		if d.IsDir() {
			return os.Mkdir(dest, 0700)
		}
		if !d.Type().IsRegular() || strings.HasPrefix(name, "../") {
			return errors.New("目录含链接或特殊文件，已取消迁移")
		}
		in, e := os.Open(filepath.Join(src, filepath.FromSlash(name)))
		if e != nil {
			return e
		}
		defer in.Close()
		out, e := os.OpenFile(dest, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
		if e != nil {
			return e
		}
		_, e = io.Copy(out, in)
		return errors.Join(e, out.Sync(), out.Close())
	})
	if err != nil {
		return err
	}
	return os.Rename(tmp, dst)
}
