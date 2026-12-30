package appagent

import (
	"context"
	"crypto/rand"
	"errors"
	"io"
	"log/slog"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/coolerks/Fealdhord/internal/marketplace"
	"golang.org/x/text/unicode/norm"
)

const maxPreviewFileBytes = 512 << 10

type SkillMarketPreview struct {
	Skill        Skill                        `json:"skill"`
	Audit        marketplace.SkillAuditReport `json:"audit"`
	Hash         string                       `json:"hash,omitempty"`
	RepoURL      string                       `json:"repoUrl,omitempty"`
	MarketURL    string                       `json:"marketUrl,omitempty"`
	IsUpdate     bool                         `json:"isUpdate,omitempty"`
	NameConflict bool                         `json:"nameConflict,omitempty"`
}

type SkillFilePreview struct {
	Path      string `json:"path"`
	Content   string `json:"content"`
	Size      int64  `json:"size"`
	Truncated bool   `json:"truncated,omitempty"`
	Binary    bool   `json:"binary,omitempty"`
}

type SkillUpdateStatus struct {
	Name        string `json:"name"`
	SourceID    string `json:"sourceId"`
	Repo        string `json:"repo"`
	SkillID     string `json:"skillId"`
	CurrentHash string `json:"currentHash,omitempty"`
	LatestHash  string `json:"latestHash,omitempty"`
	HasUpdate   bool   `json:"hasUpdate"`
	Error       string `json:"error,omitempty"`
}

func (a *Platform) SetMarketplaceService(svc *marketplace.Service) {
	if svc != nil {
		a.market = svc
	}
}

func (a *Platform) marketplaceService() *marketplace.Service {
	if a.market == nil {
		a.market = marketplace.NewService(marketplace.Options{CacheDir: a.dir})
	}
	return a.market
}

func (a *Platform) ListSkillMarket(ctx context.Context, page int) (marketplace.SkillListResult, error) {
	res, err := a.marketplaceService().ListSkills(ctx, page)
	if err != nil {
		return marketplace.SkillListResult{}, err
	}
	installedBySource := make(map[string]Skill)
	for _, skill := range a.Skills() {
		if skill.Source != nil && skill.Source.ID != "" {
			installedBySource[skill.Source.ID] = skill
		}
	}
	for i := range res.Items {
		if local, ok := installedBySource[res.Items[i].ID]; ok {
			res.Items[i].Installed = true
			res.Items[i].InstalledAs = local.Name
		}
	}
	return res, nil
}

func (a *Platform) SearchSkillMarket(ctx context.Context, query string, limit int) (marketplace.SkillSearchResult, error) {
	res, err := a.marketplaceService().SearchSkills(ctx, query, limit)
	if err != nil {
		return marketplace.SkillSearchResult{}, err
	}
	installedBySource := make(map[string]Skill)
	for _, skill := range a.Skills() {
		if skill.Source != nil && skill.Source.ID != "" {
			installedBySource[skill.Source.ID] = skill
		}
	}
	for i := range res.Items {
		if local, ok := installedBySource[res.Items[i].ID]; ok {
			res.Items[i].Installed = true
			res.Items[i].InstalledAs = local.Name
		}
	}
	return res, nil
}

func (a *Platform) PreviewMarketSkill(ctx context.Context, source, skillID string) (SkillMarketPreview, error) {
	svc := a.marketplaceService()

	var (
		pkg      marketplace.SkillDownloadPackage
		pkgErr   error
		audit    marketplace.SkillAuditReport
		auditErr error
		wg       sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		pkg, pkgErr = svc.DownloadSkill(ctx, source, skillID)
	}()
	go func() {
		defer wg.Done()
		audit, auditErr = svc.AuditSkill(ctx, source, skillID)
	}()
	wg.Wait()

	if pkgErr != nil {
		return SkillMarketPreview{}, pkgErr
	}
	if auditErr != nil {
		audit = marketplace.SkillAuditReport{
			ID:     pkg.ID,
			Source: pkg.Source,
			Slug:   pkg.Skill,
			Audits: []marketplace.SkillAuditEntry{},
		}
	}

	srcMeta := &SkillSource{
		Provider: marketplace.ProviderSkillsSH,
		ID:       pkg.ID,
		Repo:     pkg.Source,
		Hash:     pkg.Hash,
	}
	skill, isUpdate, conflict, err := a.previewSkillFromFiles(ctx, pkg.Files, srcMeta)
	if err != nil {
		return SkillMarketPreview{}, err
	}

	return SkillMarketPreview{
		Skill:        skill,
		Audit:        audit,
		Hash:         pkg.Hash,
		RepoURL:      marketplace.SkillRepoURL(pkg.Source),
		MarketURL:    "https://skills.sh/" + pkg.ID,
		IsUpdate:     isUpdate,
		NameConflict: conflict,
	}, nil
}

func (a *Platform) previewSkillFromFiles(ctx context.Context, files []marketplace.SkillDownloadFile, src *SkillSource) (Skill, bool, bool, error) {
	if a.dir == "" {
		return Skill{}, false, false, errors.New("StorageError")
	}
	if len(files) == 0 || len(files) > maxPackageEntries {
		return Skill{}, false, false, errors.New("InvalidSkillPackage")
	}

	a.skillEdit.Lock()
	defer a.skillEdit.Unlock()

	for id, preview := range a.skillImports {
		if time.Now().After(preview.expires) {
			a.dropSkillImport(id)
		}
	}
	if len(a.skillImports) >= 4 {
		// 市场预览频繁切换时自动回收最早的一条临时预览，避免误阻断用户浏览
		var oldestID string
		var oldestExp time.Time
		for id, preview := range a.skillImports {
			if oldestID == "" || preview.expires.Before(oldestExp) {
				oldestID, oldestExp = id, preview.expires
			}
		}
		if oldestID != "" {
			a.dropSkillImport(oldestID)
		}
	}

	root := filepath.Join(a.dir, "skill-packages")
	if err := os.MkdirAll(root, 0o700); err != nil {
		return Skill{}, false, false, errors.New("StorageError")
	}
	dir, err := os.MkdirTemp(root, "import-")
	if err != nil {
		return Skill{}, false, false, errors.New("StorageError")
	}

	skill, err := extractDownloadedSkillFiles(ctx, files, dir)
	if err != nil {
		_ = os.RemoveAll(dir)
		return Skill{}, false, false, err
	}

	var isUpdate, conflict bool
	if isBuiltinSkillName(skill.Name) {
		conflict = true
	} else if existing, readErr := readSkillMetadata(filepath.Join(a.dir, "skills", skill.Name+".json")); readErr == nil {
		if src != nil && existing.Source != nil && existing.Source.ID == src.ID {
			isUpdate = true
			skill.Enabled = existing.Enabled
			skill.Icon = existing.Icon
			skill.Color = existing.Color
			skill.Source = existing.Source
		} else {
			conflict = true
		}
	} else {
		skill.Enabled = true
	}

	prior, err := a.skillVersionStamp(skill.Name)
	if err != nil {
		_ = os.RemoveAll(dir)
		return Skill{}, false, false, errors.New("StorageError")
	}

	skill.ImportID = rand.Text()
	if a.skillImports == nil {
		a.skillImports = make(map[string]skillImport)
	}
	a.skillImports[skill.ImportID] = skillImport{
		skill:        skill,
		dir:          dir,
		expires:      time.Now().Add(15 * time.Minute),
		prior:        prior,
		source:       src,
		isUpdate:     isUpdate,
		nameConflict: conflict,
	}
	return skill, isUpdate, conflict, nil
}

func extractDownloadedSkillFiles(ctx context.Context, files []marketplace.SkillDownloadFile, dir string) (Skill, error) {
	invalid := errors.New("InvalidSkillPackage")
	var prefix string
	foundSkillMD := false
	for _, f := range files {
		clean := strings.TrimPrefix(strings.ReplaceAll(f.Path, "\\", "/"), "./")
		if !validPackagePath(clean) {
			return Skill{}, invalid
		}
		if path.Base(clean) == "SKILL.md" {
			if foundSkillMD || strings.Count(clean, "/") > 1 {
				return Skill{}, invalid
			}
			foundSkillMD = true
			prefix = strings.TrimSuffix(clean, "SKILL.md")
		}
	}
	if !foundSkillMD {
		return Skill{}, invalid
	}

	seen := make(map[string]bool, len(files))
	spellings := make(map[string]string, len(files))
	var skill Skill
	var resources []SkillResource
	var total int64

	for _, f := range files {
		if err := ctx.Err(); err != nil {
			return Skill{}, err
		}
		clean := strings.TrimPrefix(strings.ReplaceAll(f.Path, "\\", "/"), "./")
		name, ok := strings.CutPrefix(clean, prefix)
		if !ok || !validPackagePath(name) {
			return Skill{}, invalid
		}
		key := strings.ToLower(norm.NFC.String(name))
		if seen[key] {
			return Skill{}, invalid
		}
		seen[key] = true
		for candidate := name; candidate != "."; candidate = path.Dir(candidate) {
			folded := strings.ToLower(norm.NFC.String(candidate))
			if prior, exists := spellings[folded]; exists && prior != candidate {
				return Skill{}, invalid
			}
			spellings[folded] = candidate
		}

		data := []byte(f.Contents)
		n := int64(len(data))
		limit := int64(maxPackageFile)
		sizeCode := "SkillArchiveFileTooLarge"
		if name == "SKILL.md" {
			limit, sizeCode = maxSkillText, "SkillTextTooLarge"
		}
		if n > limit {
			return Skill{}, errors.New(sizeCode)
		}
		if n > maxPackageExpanded-total {
			return Skill{}, errors.New("SkillArchiveExpandedTooLarge")
		}
		destination := filepath.Join(dir, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(destination), 0o700); err != nil {
			return Skill{}, invalid
		}
		if err := os.WriteFile(destination, data, 0o600); err != nil {
			return Skill{}, invalid
		}
		total += n
		if name == "SKILL.md" {
			parsed, err := parseSkill(f.Contents, true)
			if err != nil {
				return Skill{}, err
			}
			skill = parsed
		} else {
			resources = append(resources, SkillResource{Path: name, Size: n})
		}
	}
	slices.SortFunc(resources, func(a, b SkillResource) int {
		return strings.Compare(a.Path, b.Path)
	})
	skill.Resources = resources
	return skill, nil
}

func (a *Platform) ReadSkillImportFile(importID, relPath string) (SkillFilePreview, error) {
	if importID == "" || !validPackagePath(relPath) {
		return SkillFilePreview{}, errors.New("InvalidSkillPackage")
	}
	a.skillEdit.Lock()
	pending, ok := a.skillImports[importID]
	if ok && time.Now().After(pending.expires) {
		a.dropSkillImport(importID)
		ok = false
	}
	dir := pending.dir
	a.skillEdit.Unlock()
	if !ok {
		return SkillFilePreview{}, errors.New("SkillImportExpired")
	}

	return readPreviewFile(filepath.Join(dir, filepath.FromSlash(relPath)), relPath)
}

func (a *Platform) ReadSkillFile(name, relPath string) (SkillFilePreview, error) {
	if !skillName.MatchString(name) || !validPackagePath(relPath) {
		return SkillFilePreview{}, errors.New("InvalidSkill")
	}
	if builtin, ok := a.builtinSkillByName(name); ok {
		if relPath == "SKILL.md" {
			return SkillFilePreview{Path: relPath, Content: builtin.Markdown, Size: int64(len(builtin.Markdown))}, nil
		}
		for _, res := range builtin.Resources {
			if res.Path == relPath {
				return SkillFilePreview{Path: relPath, Content: res.Text, Size: int64(len(res.Text))}, nil
			}
		}
		return SkillFilePreview{}, errors.New("SkillFileUnreadable")
	}
	if a.dir == "" {
		return SkillFilePreview{}, errors.New("InvalidSkill")
	}
	skill, err := readSkill(filepath.Join(a.dir, "skills", name+".json"))
	if err != nil {
		return SkillFilePreview{}, errors.New("InvalidSkill")
	}
	if skill.Revision != "" {
		return readPreviewFile(filepath.Join(a.skillDirectory(skill), filepath.FromSlash(relPath)), relPath)
	}
	if relPath == "SKILL.md" {
		return SkillFilePreview{Path: relPath, Content: skill.Markdown, Size: int64(len(skill.Markdown))}, nil
	}
	for _, res := range skill.Resources {
		if res.Path == relPath {
			return SkillFilePreview{Path: relPath, Content: res.Text, Size: int64(len(res.Text))}, nil
		}
	}
	return SkillFilePreview{}, errors.New("SkillFileUnreadable")
}

func readPreviewFile(target, relPath string) (SkillFilePreview, error) {
	info, err := os.Lstat(target)
	if err != nil || !info.Mode().IsRegular() {
		return SkillFilePreview{}, errors.New("SkillFileUnreadable")
	}
	file, err := os.Open(target)
	if err != nil {
		return SkillFilePreview{}, errors.New("SkillFileUnreadable")
	}
	defer file.Close()

	buf, err := io.ReadAll(io.LimitReader(file, maxPreviewFileBytes+1))
	if err != nil {
		return SkillFilePreview{}, errors.New("SkillFileUnreadable")
	}
	truncated := len(buf) > maxPreviewFileBytes
	if truncated {
		buf = buf[:maxPreviewFileBytes]
	}
	if !utf8.Valid(buf) || strings.ContainsRune(string(buf), 0) {
		return SkillFilePreview{
			Path:   relPath,
			Size:   info.Size(),
			Binary: true,
		}, nil
	}
	return SkillFilePreview{
		Path:      relPath,
		Content:   string(buf),
		Size:      info.Size(),
		Truncated: truncated,
	}, nil
}

func (a *Platform) CheckSkillUpdates(ctx context.Context) ([]SkillUpdateStatus, error) {
	skills := a.Skills()
	var targets []Skill
	for _, s := range skills {
		if s.Builtin || s.Source == nil || s.Source.Provider != marketplace.ProviderSkillsSH || s.Source.Repo == "" || s.Source.ID == "" {
			continue
		}
		targets = append(targets, s)
	}
	if len(targets) == 0 {
		return []SkillUpdateStatus{}, nil
	}

	svc := a.marketplaceService()
	results := make([]SkillUpdateStatus, len(targets))
	sem := make(chan struct{}, 4)
	var wg sync.WaitGroup

	for i, s := range targets {
		skillID := strings.TrimPrefix(s.Source.ID, s.Source.Repo+"/")
		if skillID == "" || skillID == s.Source.ID {
			skillID = s.Name
		}
		wg.Add(1)
		go func(idx int, skill Skill, remoteSkillID string) {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()

			status := SkillUpdateStatus{
				Name:        skill.Name,
				SourceID:    skill.Source.ID,
				Repo:        skill.Source.Repo,
				SkillID:     remoteSkillID,
				CurrentHash: skill.Source.Hash,
			}
			pkg, err := svc.DownloadSkill(ctx, skill.Source.Repo, remoteSkillID)
			if err != nil {
				status.Error = err.Error()
			} else {
				status.LatestHash = pkg.Hash
				status.HasUpdate = pkg.Hash != "" && pkg.Hash != skill.Source.Hash
			}
			results[idx] = status
		}(i, s, skillID)
	}
	wg.Wait()

	var updates int
	for _, r := range results {
		if r.HasUpdate {
			updates++
		}
	}
	slog.Info("检查 Skill 市场更新完成", "component", "appagent", "checked", len(results), "updates", updates)
	return results, nil
}

func (a *Platform) ListMCPMarket(ctx context.Context, query marketplace.MCPMarketQuery) (marketplace.MCPMarketListResult, error) {
	res, err := a.marketplaceService().ListMCP(ctx, query)
	if err != nil {
		return marketplace.MCPMarketListResult{}, err
	}
	a.annotateInstalledMCP(res.Items)
	return res, nil
}

func (a *Platform) GetMCPMarketServer(ctx context.Context, provider, id string) (marketplace.MCPMarketItem, error) {
	item, err := a.marketplaceService().GetMCPServer(ctx, provider, id)
	if err != nil {
		return marketplace.MCPMarketItem{}, err
	}
	items := []marketplace.MCPMarketItem{item}
	a.annotateInstalledMCP(items)
	return items[0], nil
}

func (a *Platform) annotateInstalledMCP(items []marketplace.MCPMarketItem) {
	saved, err := a.savedClients()
	if err != nil || len(saved) == 0 {
		return
	}
	byCanonical := make(map[string][]string)
	byServerKey := make(map[string][]string)
	for id, cfg := range saved {
		if cfg.Source == nil {
			continue
		}
		if cfg.Source.CanonicalID != "" {
			byCanonical[cfg.Source.CanonicalID] = append(byCanonical[cfg.Source.CanonicalID], id)
		}
		if cfg.Source.Provider != "" && cfg.Source.ServerID != "" {
			k := cfg.Source.Provider + ":" + cfg.Source.ServerID
			byServerKey[k] = append(byServerKey[k], id)
		}
	}
	for i := range items {
		var matched []string
		if ids := byCanonical[items[i].CanonicalID]; len(ids) > 0 {
			matched = append(matched, ids...)
		}
		if ids := byServerKey[items[i].Provider+":"+items[i].ID]; len(ids) > 0 {
			for _, id := range ids {
				if !slices.Contains(matched, id) {
					matched = append(matched, id)
				}
			}
		}
		if len(matched) > 0 {
			slices.Sort(matched)
			items[i].Installed = true
			items[i].InstalledCount = len(matched)
			items[i].InstalledIDs = matched
		}
	}
}

var bracePlaceholderPattern = regexp.MustCompile(`\$\{([A-Za-z0-9_.-]+)\}|\{([A-Za-z0-9_.-]+)\}`)

// BuildMCPClientConfig 根据市场安装选项和用户参数生成安全的 ClientConfig。
func BuildMCPClientConfig(item marketplace.MCPMarketItem, opt marketplace.MCPInstallOption, name string, params map[string]string, startupTimeout int) (ClientConfig, error) {
	if !opt.Supported {
		return ClientConfig{}, errors.New("MCPInstallMethodUnsupported")
	}
	for _, p := range opt.Parameters {
		if !p.Secret {
			continue
		}
		if p.Target == "url" || p.Target == "arg" {
			return ClientConfig{}, errors.New("MCPSecretInPlainField")
		}
		tok1, tok2 := "${"+p.Key+"}", "{"+p.Key+"}"
		if strings.Contains(opt.Endpoint, tok1) || strings.Contains(opt.Endpoint, tok2) ||
			strings.Contains(opt.Command, tok1) || strings.Contains(opt.Command, tok2) {
			return ClientConfig{}, errors.New("MCPSecretInPlainField")
		}
		for _, arg := range opt.Args {
			if strings.Contains(arg, tok1) || strings.Contains(arg, tok2) {
				return ClientConfig{}, errors.New("MCPSecretInPlainField")
			}
		}
	}
	displayName := strings.TrimSpace(name)
	if displayName == "" {
		displayName = sanitizeMCPClientName(item.Name)
	}

	resolved := make(map[string]string, len(opt.Parameters))
	for _, p := range opt.Parameters {
		val := strings.TrimSpace(params[p.Key])
		if val == "" {
			val = p.Default
		}
		if p.Required && val == "" {
			return ClientConfig{}, errors.New("MCPMissingRequiredParam:" + p.Key)
		}
		resolved[p.Key] = val
		resolved[strings.ToLower(p.Key)] = val
	}
	for k, v := range params {
		if _, ok := resolved[k]; !ok {
			resolved[k] = v
		}
	}

	replacePlaceholders := func(input string) string {
		return bracePlaceholderPattern.ReplaceAllStringFunc(input, func(match string) string {
			sub := bracePlaceholderPattern.FindStringSubmatch(match)
			key := sub[1]
			if key == "" {
				key = sub[2]
			}
			if val, ok := resolved[key]; ok {
				return val
			}
			if val, ok := resolved[strings.ToLower(key)]; ok {
				return val
			}
			return ""
		})
	}

	cfg := ClientConfig{
		Name:          displayName,
		NewConnection: true,
		Source: &MCPClientSource{
			Provider:      item.Provider,
			ServerID:      item.ID,
			CanonicalID:   item.CanonicalID,
			Version:       item.Version,
			InstallMethod: opt.Name,
			Homepage:      item.Homepage,
			Repository:    item.RepoURL,
			InstalledAt:   time.Now().UTC().Format(time.RFC3339),
		},
	}

	if opt.Transport == "stdio" {
		cfg.Command = replacePlaceholders(opt.Command)
		cfg.Args = make([]string, 0, len(opt.Args))
		for _, arg := range opt.Args {
			replaced := replacePlaceholders(arg)
			if replaced != "" || !strings.Contains(arg, "${") {
				cfg.Args = append(cfg.Args, replaced)
			}
		}
		if startupTimeout <= 0 {
			startupTimeout = 300
		}
		cfg.StartupTimeout = startupTimeout
		cfg.InjectProxyEnv = true

		envKeys := make([]string, 0, len(opt.EnvTemplate))
		for k := range opt.EnvTemplate {
			envKeys = append(envKeys, k)
		}
		slices.Sort(envKeys)
		for _, k := range envKeys {
			val := replacePlaceholders(opt.EnvTemplate[k])
			if val != "" {
				cfg.Environment = append(cfg.Environment, ClientValue{Name: k, Value: val})
			}
		}
	} else {
		cfg.Endpoint = replacePlaceholders(opt.Endpoint)
		if opt.Auth == "oauth" || opt.Auth == "oauth2" {
			cfg.AuthMode = "oauth"
		}
		headerKeys := make([]string, 0, len(opt.HeadersTemplate))
		for k := range opt.HeadersTemplate {
			headerKeys = append(headerKeys, k)
		}
		slices.Sort(headerKeys)
		for _, k := range headerKeys {
			val := strings.TrimSpace(replacePlaceholders(opt.HeadersTemplate[k]))
			if val == "" || strings.EqualFold(val, "Bearer") {
				continue
			}
			cfg.Headers = append(cfg.Headers, ClientValue{Name: k, Value: val})
		}
	}

	return cfg, nil
}

func sanitizeMCPClientName(raw string) string {
	var b strings.Builder
	for _, r := range strings.TrimSpace(raw) {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') ||
			strings.ContainsRune(" _-.·", r) || r >= 0x4E00 {
			b.WriteRune(r)
		} else {
			b.WriteRune(' ')
		}
	}
	res := strings.Join(strings.Fields(b.String()), " ")
	if res == "" {
		return "MCP Server"
	}
	if utf8.RuneCountInString(res) > 48 {
		runes := []rune(res)
		res = string(runes[:48])
	}
	return res
}

// --- API 绑定方法（桌面 Wails 与自托管 Web 共用） ---

func (a *API) ListSkillMarket(ctx context.Context, page int) (marketplace.SkillListResult, error) {
	return a.platform.ListSkillMarket(ctx, page)
}

func (a *API) SearchSkillMarket(ctx context.Context, query string, limit int) (marketplace.SkillSearchResult, error) {
	return a.platform.SearchSkillMarket(ctx, query, limit)
}

func (a *API) PreviewMarketSkill(ctx context.Context, source, skillID string) (SkillMarketPreview, error) {
	return a.platform.PreviewMarketSkill(ctx, source, skillID)
}

func (a *API) ReadSkillImportFile(importID, relPath string) (SkillFilePreview, error) {
	return a.platform.ReadSkillImportFile(importID, relPath)
}

func (a *API) ReadSkillFile(name, relPath string) (SkillFilePreview, error) {
	return a.platform.ReadSkillFile(name, relPath)
}

func (a *API) CheckSkillUpdates(ctx context.Context) ([]SkillUpdateStatus, error) {
	return a.platform.CheckSkillUpdates(ctx)
}

func (a *API) ListMCPMarket(ctx context.Context, query marketplace.MCPMarketQuery) (marketplace.MCPMarketListResult, error) {
	return a.platform.ListMCPMarket(ctx, query)
}

func (a *API) GetMCPMarketServer(ctx context.Context, provider, id string) (marketplace.MCPMarketItem, error) {
	return a.platform.GetMCPMarketServer(ctx, provider, id)
}

func (a *API) CancelMCPConnect(attemptID string) bool {
	return a.platform.CancelMCPConnect(attemptID)
}

func (a *API) MCPOAuthStatus(attemptID string) MCPOAuthState {
	return a.platform.MCPOAuthStatus(attemptID)
}
