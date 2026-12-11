package refresh

import (
	"context"
	"errors"
	"fmt"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"net/http"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

type fetchFunc func(context.Context, string, netpolicy.Request) (netpolicy.Response, error)

func (f fetchFunc) Fetch(ctx context.Context, url string, request netpolicy.Request) (netpolicy.Response, error) {
	return f(ctx, url, request)
}
func refreshStore(t *testing.T) *database.Store {
	t.Helper()
	s, err := database.Open(context.Background(), filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.Close() })
	return s
}
func addFeed(t *testing.T, s *database.Store, url string) string {
	t.Helper()
	id, err := s.EnsureFeed(context.Background(), url, "测试源")
	if err != nil {
		t.Fatal(err)
	}
	return id
}
func await(t *testing.T, s *Service, id string) Snapshot {
	t.Helper()
	deadline := time.NewTimer(3 * time.Second)
	defer deadline.Stop()
	ticker := time.NewTicker(time.Millisecond)
	defer ticker.Stop()
	for {
		result := s.Get(context.Background(), OperationRequest{OperationID: id})
		if result.Data.Status != "running" && result.Data.Status != "cancelling" {
			return *result.Data
		}
		select {
		case <-deadline.C:
			t.Fatal("操作未结束")
		case <-ticker.C:
		}
	}
}

func TestManualRefreshSkipsReadLaterSystemFeed(t *testing.T) {
	ctx := context.Background()
	store := refreshStore(t)
	systemID, err := store.EnsureReadLaterFeed(ctx)
	if err != nil {
		t.Fatal(err)
	}
	normalID := addFeed(t, store, "https://example.test/feed")
	var calls atomic.Int32
	service := NewService(ctx, store, fetchFunc(func(_ context.Context, url string, _ netpolicy.Request) (netpolicy.Response, error) {
		calls.Add(1)
		if url != "https://example.test/feed" {
			t.Errorf("刷新访问了系统订阅: %s", url)
		}
		return netpolicy.Response{URL: url, Status: http.StatusNotModified}, nil
	}), nil, nil)
	defer service.Close()
	all := service.Start(ctx, StartRequest{})
	if !all.OK || all.Data.Total != 1 {
		t.Fatalf("刷新全部应只包含普通订阅: %+v", all)
	}
	if result := await(t, service, all.Data.OperationID); len(result.Results) != 1 || result.Results[0].FeedID != normalID {
		t.Fatalf("刷新结果不正确: %+v", result)
	}
	explicit := service.Start(ctx, StartRequest{FeedIDs: []string{systemID}})
	if !explicit.OK {
		t.Fatal(explicit)
	}
	if result := await(t, service, explicit.Data.OperationID); result.SkippedCount != 1 || calls.Load() != 1 {
		t.Fatalf("单独刷新系统订阅应跳过: %+v, requests=%d", result, calls.Load())
	}
}

func TestMergedRefresh304AndBadValidator(t *testing.T) {
	store := refreshStore(t)
	id := addFeed(t, store, "https://example.test/feed")
	var calls atomic.Int32
	entered, release := make(chan struct{}), make(chan struct{})
	f := fetchFunc(func(ctx context.Context, url string, request netpolicy.Request) (netpolicy.Response, error) {
		switch calls.Add(1) {
		case 1:
			close(entered)
			<-release
			return netpolicy.Response{URL: url, Status: 200, Header: http.Header{"Etag": []string{"v1"}}, Body: []byte(`<rss version="2.0"><channel><title>T</title><description>T</description><link>https://example.test/</link><item><guid>one</guid><title>正文</title></item></channel></rss>`)}, nil
		case 2:
			if request.ETag != "v1" {
				t.Error("未发送条件请求")
			}
			return netpolicy.Response{URL: url, Status: 304}, nil
		default:
			return netpolicy.Response{URL: url, Status: 200, Header: http.Header{"Etag": []string{"bad"}}, Body: []byte("malformed")}, nil
		}
	})
	service := NewService(context.Background(), store, f, nil, nil)
	defer service.Close()
	first := service.Start(context.Background(), StartRequest{FeedIDs: []string{id}})
	<-entered
	second := service.Start(context.Background(), StartRequest{FeedIDs: []string{id}})
	if first.Data.OperationID != second.Data.OperationID {
		t.Fatal("同源并发未合并")
	}
	close(release)
	if result := await(t, service, first.Data.OperationID); result.Status != "completed" || calls.Load() != 1 {
		t.Fatalf("刷新失败 %+v", result)
	}
	rows, _ := store.ListArticles(context.Background(), 10)
	before := rows[0].ID
	for i := 0; i < 2; i++ {
		next := service.Start(context.Background(), StartRequest{FeedIDs: []string{id}})
		result := await(t, service, next.Data.OperationID)
		if i == 0 && result.Status != "completed" || i == 1 && result.Status != "partial" {
			t.Fatalf("终态错误 %+v", result)
		}
	}
	row, _ := store.GetSubscription(context.Background(), id)
	rows, _ = store.ListArticles(context.Background(), 10)
	if row.ETag != "v1" || len(rows) != 1 || rows[0].ID != before || row.LastErrorCode != "FeedParseError" {
		t.Fatal("失败覆盖旧数据或 validator")
	}
}
func TestRateLimitPersistsAndCancel(t *testing.T) {
	store := refreshStore(t)
	ctx := context.Background()
	id := addFeed(t, store, "https://limited.test/feed")
	now := time.Date(2026, 11, 5, 0, 0, 0, 0, time.UTC)
	var calls atomic.Int32
	service := NewService(ctx, store, fetchFunc(func(context.Context, string, netpolicy.Request) (netpolicy.Response, error) {
		calls.Add(1)
		return netpolicy.Response{Status: 429, Header: http.Header{"Retry-After": []string{"7200"}}}, nil
	}), nil, nil)
	service.now = func() time.Time { return now }
	defer service.Close()
	operation := service.Start(ctx, StartRequest{FeedIDs: []string{id}})
	await(t, service, operation.Data.OperationID)
	row, _ := store.GetSubscription(ctx, id)
	if row.LastErrorCode != "RateLimitError" || row.NextCheckAt == nil || *row.NextCheckAt < now.Add(2*time.Hour).UnixMilli() {
		t.Fatal("限流未持久化")
	}
	next := service.Start(ctx, StartRequest{FeedIDs: []string{id}})
	await(t, service, next.Data.OperationID)
	if calls.Load() != 1 {
		t.Fatal("手动刷新绕过 Retry-After")
	}
	other := addFeed(t, store, "https://cancel.test/feed")
	entered := make(chan struct{})
	var once sync.Once
	cancelService := NewService(ctx, store, fetchFunc(func(ctx context.Context, _ string, _ netpolicy.Request) (netpolicy.Response, error) {
		once.Do(func() { close(entered) })
		<-ctx.Done()
		return netpolicy.Response{}, ctx.Err()
	}), nil, nil)
	defer cancelService.Close()
	started := cancelService.Start(ctx, StartRequest{FeedIDs: []string{other}})
	<-entered
	cancelService.Cancel(ctx, OperationRequest{OperationID: started.Data.OperationID})
	if done := await(t, cancelService, started.Data.OperationID); done.Status != "cancelled" {
		t.Fatal(done)
	}
	if _, err := store.GetSubscription(ctx, other); errors.Is(err, context.Canceled) {
		t.Fatal("取消污染仓储")
	}
}

func TestBoundedGlobalAndPerHostConcurrency(t *testing.T) {
	store := refreshStore(t)
	ids := []string{}
	for _, address := range []string{"https://same.test/a", "https://same.test/b", "https://same.test/c", "https://other.test/a", "https://third.test/a", "https://fourth.test/a"} {
		ids = append(ids, addFeed(t, store, address))
	}
	var mu sync.Mutex
	active, hostActive, maxActive, maxHost := 0, 0, 0, 0
	entered := make(chan struct{}, 6)
	release := make(chan struct{})
	service := NewService(context.Background(), store, fetchFunc(func(ctx context.Context, address string, _ netpolicy.Request) (netpolicy.Response, error) {
		same := strings.Contains(address, "same.test")
		mu.Lock()
		active++
		if same {
			hostActive++
		}
		if active > maxActive {
			maxActive = active
		}
		if hostActive > maxHost {
			maxHost = hostActive
		}
		mu.Unlock()
		if same {
			entered <- struct{}{}
		}
		select {
		case <-release:
		case <-ctx.Done():
		}
		mu.Lock()
		active--
		if same {
			hostActive--
		}
		mu.Unlock()
		return netpolicy.Response{URL: address, Status: 304}, nil
	}), nil, nil)
	defer service.Close()
	started := service.Start(context.Background(), StartRequest{FeedIDs: ids})
	<-entered
	<-entered
	close(release)
	await(t, service, started.Data.OperationID)
	if maxActive > 4 || maxHost > 2 || maxHost < 2 {
		t.Fatalf("并发边界不正确 global=%d host=%d", maxActive, maxHost)
	}
}

func TestBoundedProgressEventsKeepFullResultAPI(t *testing.T) {
	var events []Event
	service := NewService(context.Background(), nil, nil, func(event Event) { events = append(events, event) }, nil)
	defer service.Close()
	now := time.Unix(1000, 0)
	service.now = func() time.Time { return now }
	r := &run{snapshot: Snapshot{OperationID: "op", Generation: 1, Status: "running", FailedCount: 120}}
	for i := range 1000 {
		r.snapshot.Results = append(r.snapshot.Results, FeedResult{FeedID: fmt.Sprint(i), Status: "failed"})
	}
	value := eventSnapshot(r)
	if len(value.Results) != 100 || !value.ResultsTruncated || len(snapshot(r).Results) != 1000 || snapshot(r).ResultsTruncated {
		t.Fatal("进度截断污染了完整结果")
	}
	for i := range 100 {
		value.Sequence = i + 1
		service.publish(value)
	}
	if len(events) != 1 {
		t.Fatal("频繁进度未节流", len(events))
	}
	now = now.Add(200 * time.Millisecond)
	service.publish(value)
	value.Status = "completed"
	service.publish(value)
	if len(events) != 3 || events[2].Payload.FailedCount != 120 {
		t.Fatal("终态或累计失败计数丢失", events)
	}
}

func TestRefreshUsesOnlySavedTargetsForSubscriptionURL(t *testing.T) {
	ctx := t.Context()
	store := refreshStore(t)
	input := database.SubscriptionInput{
		URL: "http://nas.internal/rss", Title: "内网订阅",
		RestrictedTargets: []string{"http://nas.internal:80 → 192.168.4.7:80"},
	}
	id, err := store.AddSubscription(ctx, input, nil, database.FeedCheck{At: 1, ETag: "feed"})
	if err != nil {
		t.Fatal(err)
	}
	lookups := make(chan netpolicy.Request, 2)
	service := NewService(ctx, store, fetchFunc(func(_ context.Context, url string, request netpolicy.Request) (netpolicy.Response, error) {
		lookups <- request
		return netpolicy.Response{URL: url, Status: http.StatusNotModified}, nil
	}), nil, nil)
	defer service.Close()
	refresh := func() netpolicy.Request {
		t.Helper()
		result := service.Start(ctx, StartRequest{FeedIDs: []string{id}})
		if !result.OK {
			t.Fatal(result.Error)
		}
		snapshot := await(t, service, result.Data.OperationID)
		if len(snapshot.Results) != 1 || snapshot.Results[0].Status != "completed" {
			t.Fatalf("刷新失败：%+v", snapshot.Results)
		}
		return <-lookups
	}
	if request := refresh(); len(request.RestrictedTargets) != 1 || request.RestrictedTargets[0] != input.RestrictedTargets[0] {
		t.Fatalf("刷新未读取订阅授权：%+v", request)
	}
	row, err := store.GetSubscription(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	input.URL = "https://example.test/rss"
	input.RestrictedTargets = nil
	if err := store.UpdateSubscription(ctx, id, row.Revision, input); err != nil {
		t.Fatal(err)
	}
	if request := refresh(); request.RestrictedTargets != nil {
		t.Fatalf("修改地址后刷新继承了旧授权：%+v", request)
	}
}
