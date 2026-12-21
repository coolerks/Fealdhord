package backup

import (
	"archive/zip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"time"
)

const (
	CurrentFormatVersion = 1
	ManifestEntryName    = "manifest.json"
	DBEntryName          = "db/fealdhord.db"
)

type Includes struct {
	Themes     bool `json:"themes"`
	Skills     bool `json:"skills"`
	Configs    bool `json:"configs"`
	MediaCache bool `json:"media_cache"`
}

type ManifestFile struct {
	Path   string `json:"path"`
	Size   int64  `json:"size"`
	SHA256 string `json:"sha256"`
}

type Manifest struct {
	FormatVersion   int            `json:"format_version"`
	CreatedAt       string         `json:"created_at"`
	AppVersion      string         `json:"app_version"`
	DBSchemaVersion int64          `json:"db_schema_version"`
	DeviceID        string         `json:"device_id"`
	DeviceName      string         `json:"device_name"`
	OS              string         `json:"os"`
	Arch            string         `json:"arch"`
	Includes        Includes       `json:"includes"`
	Files           []ManifestFile `json:"files"`
}

type PackageInputs struct {
	SnapshotDBPath  string
	DBSchemaVersion int64
	AppVersion      string
	DeviceID        string
	DeviceName      string
	ThemesDir       string
	AIPlatformDir   string
	MediaCacheDir   string
	IncludeMedia    bool
}

// cleanArchivePath 严格校验包内相对路径，防止路径穿越、绝对路径或跨平台非法路径。
func cleanArchivePath(raw string) (string, error) {
	if raw == "" || strings.ContainsRune(raw, 0) || strings.Contains(raw, "\\") {
		return "", fmt.Errorf("非法备份路径: %q", raw)
	}
	if strings.HasPrefix(raw, "/") || (len(raw) >= 2 && raw[1] == ':') {
		return "", fmt.Errorf("备份路径不能为绝对路径: %q", raw)
	}
	cleaned := path.Clean(raw)
	if cleaned == "." || cleaned == ".." || strings.HasPrefix(cleaned, "../") || strings.Contains(cleaned, "/../") {
		return "", fmt.Errorf("检测到路径穿越: %q", raw)
	}
	return cleaned, nil
}

// sanitizeMCPClientsJSON 剥离 mcp-clients.json 中的凭据引用与任何敏感字段，确保明文包不含凭据。
func sanitizeMCPClientsJSON(raw []byte) ([]byte, error) {
	var parsed any
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, err
	}
	stripSecretKeys(parsed)
	return json.MarshalIndent(parsed, "", "  ")
}

func stripSecretKeys(node any) {
	switch v := node.(type) {
	case map[string]any:
		for key, child := range v {
			lower := strings.ToLower(key)
			if lower == "secretref" || lower == "secret_ref" ||
				lower == "bearer" || lower == "token" ||
				lower == "proxypassword" || lower == "proxy_password" ||
				lower == "password" || lower == "apikey" || lower == "api_key" ||
				lower == "secret" || lower == "clientsecret" || lower == "client_secret" {
				delete(v, key)
				continue
			}
			stripSecretKeys(child)
		}
	case []any:
		for _, item := range v {
			stripSecretKeys(item)
		}
	}
}

// BuildPlainArchive 生成未加密的 .fhbak ZIP 包并写入 manifest.json 与 SHA-256 校验清单。
func BuildPlainArchive(ctx context.Context, dstPath string, in PackageInputs) (Manifest, error) {
	out, err := os.OpenFile(dstPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return Manifest{}, err
	}
	defer func() {
		if err != nil {
			_ = out.Close()
			_ = os.Remove(dstPath)
		}
	}()

	zw := zip.NewWriter(out)
	var files []ManifestFile
	manifest := Manifest{
		FormatVersion:   CurrentFormatVersion,
		CreatedAt:       time.Now().UTC().Format(time.RFC3339),
		AppVersion:      in.AppVersion,
		DBSchemaVersion: in.DBSchemaVersion,
		DeviceID:        in.DeviceID,
		DeviceName:      in.DeviceName,
		OS:              runtime.GOOS,
		Arch:            runtime.GOARCH,
		Includes: Includes{
			Themes:     true,
			Skills:     true,
			Configs:    true,
			MediaCache: in.IncludeMedia,
		},
	}

	addFile := func(arcPath, diskPath string) error {
		if err := ctx.Err(); err != nil {
			return err
		}
		clean, err := cleanArchivePath(arcPath)
		if err != nil {
			return err
		}
		info, err := os.Lstat(diskPath)
		if err != nil {
			return err
		}
		if info.Mode()&os.ModeSymlink != 0 || !info.Mode().IsRegular() {
			return nil
		}
		f, err := os.Open(diskPath)
		if err != nil {
			return err
		}
		defer f.Close()
		header := &zip.FileHeader{
			Name:     clean,
			Method:   zip.Deflate,
			Modified: info.ModTime().UTC(),
		}
		w, err := zw.CreateHeader(header)
		if err != nil {
			return err
		}
		h := sha256.New()
		n, err := io.Copy(io.MultiWriter(w, h), f)
		if err != nil {
			return err
		}
		files = append(files, ManifestFile{
			Path:   clean,
			Size:   n,
			SHA256: hex.EncodeToString(h.Sum(nil)),
		})
		return nil
	}

	addBytes := func(arcPath string, data []byte) error {
		if err := ctx.Err(); err != nil {
			return err
		}
		clean, err := cleanArchivePath(arcPath)
		if err != nil {
			return err
		}
		header := &zip.FileHeader{
			Name:     clean,
			Method:   zip.Deflate,
			Modified: time.Now().UTC(),
		}
		w, err := zw.CreateHeader(header)
		if err != nil {
			return err
		}
		if _, err := w.Write(data); err != nil {
			return err
		}
		sum := sha256.Sum256(data)
		files = append(files, ManifestFile{
			Path:   clean,
			Size:   int64(len(data)),
			SHA256: hex.EncodeToString(sum[:]),
		})
		return nil
	}

	addDir := func(diskRoot, arcPrefix string) error {
		if diskRoot == "" {
			return nil
		}
		info, statErr := os.Stat(diskRoot)
		if errors.Is(statErr, os.ErrNotExist) {
			return nil
		}
		if statErr != nil {
			return statErr
		}
		if !info.IsDir() {
			return nil
		}
		return filepath.WalkDir(diskRoot, func(curr string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil {
				return walkErr
			}
			if d.IsDir() || d.Type()&os.ModeSymlink != 0 {
				return nil
			}
			rel, err := filepath.Rel(diskRoot, curr)
			if err != nil {
				return err
			}
			arcPath := path.Join(arcPrefix, filepath.ToSlash(rel))
			return addFile(arcPath, curr)
		})
	}

	// 1. 数据库快照
	if err = addFile(DBEntryName, in.SnapshotDBPath); err != nil {
		return Manifest{}, fmt.Errorf("打包数据库快照失败: %w", err)
	}

	// 2. 自定义主题
	if err = addDir(in.ThemesDir, "themes"); err != nil {
		return Manifest{}, fmt.Errorf("打包自定义主题失败: %w", err)
	}

	// 3. 自定义 Skills 与内置 Skill 状态
	if in.AIPlatformDir != "" {
		if err = addDir(filepath.Join(in.AIPlatformDir, "skills"), "skills/metadata"); err != nil {
			return Manifest{}, fmt.Errorf("打包 Skill 元数据失败: %w", err)
		}
		if err = addDir(filepath.Join(in.AIPlatformDir, "skill-packages"), "skills/packages"); err != nil {
			return Manifest{}, fmt.Errorf("打包 Skill 资源包失败: %w", err)
		}
		builtinState := filepath.Join(in.AIPlatformDir, "builtin-skills-state.json")
		if _, statErr := os.Stat(builtinState); statErr == nil {
			if err = addFile("skills/builtin-skills-state.json", builtinState); err != nil {
				return Manifest{}, fmt.Errorf("打包内置 Skill 状态失败: %w", err)
			}
		}

		// 4. 可迁移配置（tool-permissions.json + 脱敏后的 mcp-clients.json）
		toolPerm := filepath.Join(in.AIPlatformDir, "tool-permissions.json")
		if _, statErr := os.Stat(toolPerm); statErr == nil {
			if err = addFile("configs/tool-permissions.json", toolPerm); err != nil {
				return Manifest{}, fmt.Errorf("打包工具权限配置失败: %w", err)
			}
		}
		mcpClients := filepath.Join(in.AIPlatformDir, "mcp-clients.json")
		if raw, readErr := os.ReadFile(mcpClients); readErr == nil {
			sanitized, sanErr := sanitizeMCPClientsJSON(raw)
			if sanErr == nil {
				if err = addBytes("configs/mcp-clients.json", sanitized); err != nil {
					return Manifest{}, fmt.Errorf("打包 MCP 客户端配置失败: %w", err)
				}
			}
		}
	}

	// 5. 可选：文章配图与封面缓存
	if in.IncludeMedia && in.MediaCacheDir != "" {
		if err = addDir(in.MediaCacheDir, "media"); err != nil {
			return Manifest{}, fmt.Errorf("打包媒体缓存失败: %w", err)
		}
	}

	sort.Slice(files, func(i, j int) bool { return files[i].Path < files[j].Path })
	manifest.Files = files
	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return Manifest{}, err
	}
	w, err := zw.CreateHeader(&zip.FileHeader{
		Name:     ManifestEntryName,
		Method:   zip.Deflate,
		Modified: time.Now().UTC(),
	})
	if err != nil {
		return Manifest{}, err
	}
	if _, err = w.Write(manifestBytes); err != nil {
		return Manifest{}, err
	}
	if err = zw.Close(); err != nil {
		return Manifest{}, err
	}
	if err = out.Sync(); err != nil {
		return Manifest{}, err
	}
	err = out.Close()
	if err != nil {
		return Manifest{}, err
	}
	return manifest, nil
}

// VerifyAndExtractPlainArchive 解压并完整校验未加密 ZIP 备份包（路径防穿越、SHA-256、必须包含数据库快照）。
func VerifyAndExtractPlainArchive(ctx context.Context, zipPath, extractDir string) (Manifest, error) {
	zr, err := zip.OpenReader(zipPath)
	if err != nil {
		return Manifest{}, fmt.Errorf("%w: %v", ErrCorruptArchive, err)
	}
	defer zr.Close()

	entryMap := make(map[string]*zip.File, len(zr.File))
	for _, f := range zr.File {
		if f.FileInfo().IsDir() {
			continue
		}
		if f.Mode()&os.ModeSymlink != 0 {
			return Manifest{}, fmt.Errorf("%w: 备份包不允许包含符号链接 %q", ErrCorruptArchive, f.Name)
		}
		clean, err := cleanArchivePath(f.Name)
		if err != nil {
			return Manifest{}, fmt.Errorf("%w: %v", ErrCorruptArchive, err)
		}
		if _, dup := entryMap[clean]; dup {
			return Manifest{}, fmt.Errorf("%w: 备份包存在重复条目 %q", ErrCorruptArchive, clean)
		}
		entryMap[clean] = f
	}

	manifestFile, ok := entryMap[ManifestEntryName]
	if !ok {
		return Manifest{}, fmt.Errorf("%w: 缺少 manifest.json", ErrCorruptArchive)
	}
	rc, err := manifestFile.Open()
	if err != nil {
		return Manifest{}, err
	}
	manifestBytes, err := io.ReadAll(io.LimitReader(rc, 16*1024*1024))
	_ = rc.Close()
	if err != nil {
		return Manifest{}, err
	}
	var manifest Manifest
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		return Manifest{}, fmt.Errorf("%w: manifest.json 损坏", ErrCorruptArchive)
	}
	if manifest.FormatVersion <= 0 || manifest.FormatVersion > CurrentFormatVersion {
		return Manifest{}, fmt.Errorf("备份包格式版本 %d 不受当前折栈支持，请升级应用后再恢复", manifest.FormatVersion)
	}

	manifestIndex := make(map[string]ManifestFile, len(manifest.Files))
	hasDB := false
	for _, mf := range manifest.Files {
		clean, err := cleanArchivePath(mf.Path)
		if err != nil {
			return Manifest{}, fmt.Errorf("%w: %v", ErrCorruptArchive, err)
		}
		if clean == DBEntryName {
			hasDB = true
		}
		manifestIndex[clean] = mf
	}
	if !hasDB {
		return Manifest{}, fmt.Errorf("%w: 缺少数据库快照", ErrCorruptArchive)
	}

	// 检查包内是否存在未登记的多余文件
	for name := range entryMap {
		if name == ManifestEntryName {
			continue
		}
		if _, listed := manifestIndex[name]; !listed {
			return Manifest{}, fmt.Errorf("%w: 存在未在清单登记的文件 %q", ErrCorruptArchive, name)
		}
	}

	absExtract, err := filepath.Abs(extractDir)
	if err != nil {
		return Manifest{}, err
	}
	if err := os.MkdirAll(absExtract, 0o700); err != nil {
		return Manifest{}, err
	}

	for _, mf := range manifest.Files {
		if err := ctx.Err(); err != nil {
			return Manifest{}, err
		}
		zf, exists := entryMap[mf.Path]
		if !exists {
			return Manifest{}, fmt.Errorf("%w: 缺少清单文件 %q", ErrCorruptArchive, mf.Path)
		}
		target := filepath.Join(absExtract, filepath.FromSlash(mf.Path))
		absTarget, err := filepath.Abs(target)
		if err != nil {
			return Manifest{}, err
		}
		if !strings.HasPrefix(absTarget, absExtract+string(filepath.Separator)) {
			return Manifest{}, fmt.Errorf("%w: 目标路径越界 %q", ErrCorruptArchive, mf.Path)
		}
		if err := os.MkdirAll(filepath.Dir(absTarget), 0o700); err != nil {
			return Manifest{}, err
		}
		if err := extractAndVerifyEntry(zf, absTarget, mf); err != nil {
			return Manifest{}, err
		}
	}
	return manifest, nil
}

func extractAndVerifyEntry(zf *zip.File, dstPath string, expected ManifestFile) error {
	src, err := zf.Open()
	if err != nil {
		return err
	}
	defer src.Close()

	dst, err := os.OpenFile(dstPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	h := sha256.New()
	n, copyErr := io.Copy(io.MultiWriter(dst, h), src)
	closeErr := dst.Close()
	if err := errors.Join(copyErr, closeErr); err != nil {
		return err
	}
	if n != expected.Size {
		return fmt.Errorf("%w: 文件 %q 大小不匹配", ErrCorruptArchive, expected.Path)
	}
	gotHash := hex.EncodeToString(h.Sum(nil))
	if !strings.EqualFold(gotHash, expected.SHA256) {
		return fmt.Errorf("%w: 文件 %q 校验和不匹配", ErrCorruptArchive, expected.Path)
	}
	return nil
}
