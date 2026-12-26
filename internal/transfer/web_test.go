package transfer

import (
	"context"
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestWebFilesRoundTrip(t *testing.T) {
	s, api, _, _ := testService(t, testStore(t))
	files := WebFiles(s)
	call := func(action, body string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("POST", "/files/"+action, strings.NewReader(body))
		r.Header.Set("X-Fealdhord", "1")
		files.ServeHTTP(w, r)
		return w
	}
	var p PreviewResult
	if err := json.Unmarshal(call("preview", fixtureXML).Body.Bytes(), &p); err != nil || !p.OK {
		t.Fatal(err, p.Error)
	}
	req := ImportRequest{PreviewID: p.Data.ID, Selected: selected(p)}
	if !api.ImportOPML(context.Background(), req).OK || api.ImportOPML(context.Background(), req).OK {
		t.Fatal("预览必须只可提交一次")
	}
	out := call("export", "")
	if !strings.Contains(out.Body.String(), "example.test/feed") || !strings.Contains(out.Header().Get("Content-Disposition"), "attachment") {
		t.Fatal("导出失败")
	}
	if call("preview", strings.Repeat("a", maxFileBytes+1)).Code != 413 {
		t.Fatal("未限制文件大小")
	}
}
