package aiconfig

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/database"
)

type testCredentials map[string]string

func (c testCredentials) Get(ref string) (string, error) {
	value, ok := c[ref]
	if !ok {
		return "", errors.New("missing")
	}
	return value, nil
}

func (c testCredentials) Set(ref, key string) error {
	if key == "reject" {
		return errors.New("system rejected write")
	}
	c[ref] = key
	return nil
}

func (c testCredentials) Delete(ref string) error {
	delete(c, ref)
	return nil
}

func TestProviderLifecycle(t *testing.T) {
	ctx := context.Background()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	credentials := testCredentials{}
	service := New(db.AIProviderQueries(), credentials)
	key := "secret-first"
	input := ProviderInput{Provider: Provider{Name: "Local", Protocol: "responses", BaseURL: "http://localhost:8080", Enabled: true}, APIKey: &key}
	p, err := service.SaveProvider(ctx, input)
	if err != nil {
		t.Fatal(err)
	}
	if p.BaseURL != "http://localhost:8080/v1" || !p.HasCredential || len(credentials) != 1 {
		t.Fatalf("provider = %+v", p)
	}
	model, err := service.SaveModel(ctx, Model{ProviderID: p.ID, Name: "example", Enabled: true})
	if err != nil {
		t.Fatal(err)
	}
	if err := service.Assign(ctx, "chat", model.ID); err != nil {
		t.Fatal(err)
	}
	for _, task := range []string{"summary", "overview"} {
		if err := service.Assign(ctx, task, model.ID); err != nil {
			t.Fatal(err)
		}
		if got, _, err := service.Resolve(ctx, "overview"); err != nil || got.ID != model.ID {
			t.Fatal(got.ID, err)
		}
	}
	_, adapter, err := service.Resolve(ctx, "chat")
	if err != nil || adapter == nil {
		t.Fatalf("resolve = %v", err)
	}
	input = ProviderInput{Provider: p}
	input.BaseURL = "https://different.example/v1"
	if _, err := service.SaveProvider(ctx, input); err == nil || err.Error() != "CredentialRequired" {
		t.Fatalf("changed origin: %v", err)
	}
	input.Provider = p
	rejected := "reject"
	input.APIKey = &rejected
	if _, err := service.SaveProvider(ctx, input); err == nil || err.Error() != "CredentialError" {
		t.Fatalf("rejected key: %v", err)
	}
	second := "secret-second"
	input.APIKey = &second
	input.Enabled = false
	updated, err := service.SaveProvider(ctx, input)
	if err != nil {
		t.Fatal(err)
	}
	for _, value := range credentials {
		if value != second {
			t.Fatal("old credential retained")
		}
	}
	if len(credentials) != 1 {
		t.Fatal("replacement credential missing")
	}
	if _, err := service.SaveProvider(ctx, input); err == nil || err.Error() != "Conflict" {
		t.Fatalf("stale write = %v", err)
	}
	if _, _, err := service.Resolve(ctx, "chat"); err == nil || err.Error() != "ConfigurationError" {
		t.Fatalf("disabled resolution = %v", err)
	}
	snapshot, err := service.List(ctx)
	if err != nil {
		t.Fatal(err)
	}
	wire, err := json.Marshal(snapshot)
	if err != nil {
		t.Fatal(err)
	}
	for ref := range credentials {
		if strings.Contains(string(wire), ref) || strings.Contains(string(wire), second) {
			t.Fatal("credential exposed")
		}
	}
	if err := service.DeleteProvider(ctx, p.ID, updated.Revision); err != nil {
		t.Fatal(err)
	}
	snapshot, err = service.List(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if len(snapshot.Providers)+len(snapshot.Models)+len(snapshot.Assignments)+len(credentials) != 0 {
		t.Fatal("provider deletion left dependent configuration")
	}
}

func TestConnectionUsesConfiguredModel(t *testing.T) {
	ctx := context.Background()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/messages" || r.Header.Get("x-api-key") != "test-key" {
			t.Errorf("unexpected connection request: %s", r.URL.Path)
		}
		var body struct {
			Model     string `json:"model"`
			MaxTokens int    `json:"max_tokens"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil || body.Model != "example" || body.MaxTokens != 32 {
			t.Errorf("unexpected payload: %+v, %v", body, err)
		}
		fmt.Fprint(w, `{"type":"message","role":"assistant","content":[{"type":"text","text":"OK"}],"stop_reason":"end_turn"}`)
	}))
	defer server.Close()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	service := New(db.AIProviderQueries(), testCredentials{})
	key := "test-key"
	p, err := service.SaveProvider(ctx, ProviderInput{Provider: Provider{Name: "test", Protocol: "messages", Enabled: true, BaseURL: server.URL}, APIKey: &key})
	if err != nil {
		t.Fatal(err)
	}
	m, err := service.SaveModel(ctx, Model{ProviderID: p.ID, Name: "example", Enabled: true})
	if err != nil {
		t.Fatal(err)
	}
	if err := service.TestConnection(ctx, m.ID); err != nil {
		t.Fatal(err)
	}
}

func TestFetchModelsUsesSavedProviderAndCatalogFallback(t *testing.T) {
	ctx := context.Background()
	for _, test := range []struct {
		protocol string
		basePath string
		paths    []string
	}{
		{"responses", "", []string{"/v1/models", "/api/v1/models"}},
		{"messages", "/api/v1", []string{"/api/v1/models"}},
	} {
		t.Run(test.protocol, func(t *testing.T) {
			requests := make(chan string, 4)
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
				requests <- req.URL.Path
				if req.Method != http.MethodGet {
					t.Errorf("method = %s", req.Method)
				}
				if test.protocol == "messages" {
					if req.Header.Get("x-api-key") != "test-key" || req.Header.Get("anthropic-version") != "2023-06-01" {
						t.Error("missing Messages authentication")
					}
				} else if req.Header.Get("Authorization") != "Bearer test-key" {
					t.Error("missing Bearer authentication")
				}
				if req.URL.Path == "/v1/models" {
					http.NotFound(w, req)
					return
				}
				fmt.Fprint(w, `{"data":[{"id":"model-1","display_name":"Model One"},{"id":"model-1"},{"id":""},{"id":"model-2","name":"Model Two"}]}`)
			}))
			defer server.Close()
			db, err := database.Open(ctx, filepath.Join(t.TempDir(), "models.db"))
			if err != nil {
				t.Fatal(err)
			}
			defer db.Close()
			s := New(db.AIProviderQueries(), testCredentials{})
			key := "test-key"
			p, err := s.SaveProvider(ctx, ProviderInput{Provider: Provider{Name: "test", Protocol: test.protocol, BaseURL: server.URL + test.basePath}, APIKey: &key})
			if err != nil {
				t.Fatal(err)
			}
			models, err := NewAPI(s).FetchModels(ctx, p.ID)
			if err != nil || len(models) != 2 || models[0].ID != "model-1" || models[0].DisplayName != "Model One" || models[1].DisplayName != "Model Two" {
				t.Fatalf("models = %+v, error = %v", models, err)
			}
			close(requests)
			for _, path := range test.paths {
				if got := <-requests; got != path {
					t.Fatalf("path = %q, want %q", got, path)
				}
			}
			if len(requests) != 0 {
				t.Fatal("unexpected catalog request")
			}
			snapshot, err := s.List(ctx)
			if err != nil || len(snapshot.Models) != 0 {
				t.Fatalf("fetch should not save models: %+v, %v", snapshot.Models, err)
			}
		})
	}
}

func TestModelReasoningLevelsRoundTrip(t *testing.T) {
	ctx := context.Background()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "reasoning.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	service := New(db.AIProviderQueries(), testCredentials{})
	provider, err := service.SaveProvider(ctx, ProviderInput{Provider: Provider{
		Name: "Local", Protocol: "chat_completions", BaseURL: "http://localhost:8080", Enabled: true,
	}})
	if err != nil {
		t.Fatal(err)
	}
	model, err := service.SaveModel(ctx, Model{ProviderID: provider.ID, Name: "example", Enabled: true})
	if err != nil || len(model.ReasoningLevels) != 0 {
		t.Fatalf("empty model = %+v, %v", model, err)
	}
	model.ReasoningLevels = []ReasoningLevel{{Label: "高", Value: "high"}, {Label: " 深入 ", Value: " custom_max "}}
	model, err = service.SaveModel(ctx, model)
	if err != nil {
		t.Fatal(err)
	}

	snapshot, err := service.List(ctx)
	want := []ReasoningLevel{{Label: "高", Value: "high"}, {Label: "深入", Value: "custom_max"}}
	if err != nil || len(snapshot.Models) != 1 || !slices.Equal(snapshot.Models[0].ReasoningLevels, want) {
		t.Fatalf("loaded levels = %+v, %v", snapshot.Models, err)
	}
	model.ReasoningLevels = []ReasoningLevel{{Label: "高", Value: "high"}, {Label: "重复", Value: "high"}}
	if _, err := service.SaveModel(ctx, model); err == nil || err.Error() != "InvalidReasoningLevels" {
		t.Fatalf("duplicated parameter = %v", err)
	}
	model.ReasoningLevels = []ReasoningLevel{}
	if _, err := service.SaveModel(ctx, model); err != nil {
		t.Fatal(err)
	}
	snapshot, err = service.List(ctx)
	if err != nil || len(snapshot.Models) != 1 || len(snapshot.Models[0].ReasoningLevels) != 0 {
		t.Fatalf("deleted levels were restored: %+v, %v", snapshot.Models, err)
	}
}
