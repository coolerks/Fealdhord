package marketplace

import (
	"context"
	"net/http"
	"path/filepath"
	"strings"
)

// Options 用于定制各数据源地址（便于测试注入 httptest.Server）。
type Options struct {
	CacheDir           string
	SkillsSHBaseURL    string
	RavitemerBaseURL   string
	OfficialMCPBaseURL string
	HTTPClient         *http.Client
}

// Service 聚合 Skills 与 MCP 市场数据源，并负责本机运行时探测与模板渲染。
type Service struct {
	skills    *skillsSHClient
	featured  *ravitemerClient
	official  *officialMCPClient
	runtimes  *runtimeProbe
}

func NewService(opts Options) *Service {
	client := opts.HTTPClient
	if client == nil {
		client = newHTTPClient(defaultHTTPTimeout)
	}
	cacheDir := opts.CacheDir
	if cacheDir != "" {
		cacheDir = filepath.Join(cacheDir, "marketplace-cache")
	}
	return &Service{
		skills:   newSkillsSHClient(opts.SkillsSHBaseURL, client),
		featured: newRavitemerClient(opts.RavitemerBaseURL, cacheDir, client),
		official: newOfficialMCPClient(opts.OfficialMCPBaseURL, client),
		runtimes: newRuntimeProbe(),
	}
}

func (s *Service) ListSkills(ctx context.Context, page int) (SkillListResult, error) {
	return s.skills.ListPopular(ctx, page)
}

func (s *Service) SearchSkills(ctx context.Context, query string, limit int) (SkillSearchResult, error) {
	return s.skills.Search(ctx, query, limit)
}

func (s *Service) DownloadSkill(ctx context.Context, source, skillID string) (SkillDownloadPackage, error) {
	return s.skills.Download(ctx, source, skillID)
}

func (s *Service) AuditSkill(ctx context.Context, source, skillID string) (SkillAuditReport, error) {
	return s.skills.Audit(ctx, source, skillID)
}

func (s *Service) ListMCP(ctx context.Context, query MCPMarketQuery) (MCPMarketListResult, error) {
	var (
		res MCPMarketListResult
		err error
	)
	switch strings.ToLower(strings.TrimSpace(query.Provider)) {
	case ProviderMCPOfficial:
		res, err = s.official.List(ctx, query)
	default:
		res, err = s.featured.List(ctx, query)
	}
	if err != nil {
		return MCPMarketListResult{}, err
	}
	for i := range res.Items {
		s.annotateRuntimes(&res.Items[i])
	}
	return res, nil
}

func (s *Service) GetMCPServer(ctx context.Context, provider, id string) (MCPMarketItem, error) {
	var (
		item MCPMarketItem
		err  error
	)
	switch strings.ToLower(strings.TrimSpace(provider)) {
	case ProviderMCPOfficial:
		item, err = s.official.Get(ctx, id)
	default:
		item, err = s.featured.Get(ctx, id)
	}
	if err != nil {
		return MCPMarketItem{}, err
	}
	s.annotateRuntimes(&item)
	return item, nil
}

func (s *Service) annotateRuntimes(item *MCPMarketItem) {
	for i := range item.Installations {
		opt := &item.Installations[i]
		if opt.Transport == "stdio" && opt.Runtime != "" {
			avail := s.runtimes.Available(opt.Runtime)
			opt.RuntimeAvailable = &avail
		}
	}
}
