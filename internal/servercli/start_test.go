package servercli

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/gofrs/flock"
)

func TestPrecedenceAndTLSFailClosed(t *testing.T) {
	dir := t.TempDir()
	config := filepath.Join(dir, "config")
	if err := os.Mkdir(config, 0700); err != nil {
		t.Fatal(err)
	}
	write := func(data string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(config, "server.yaml"), []byte(data), 0600); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("FEALDHORD_DATA_DIR", dir)
	for _, k := range []string{"FEALDHORD_TLS_CERT", "FEALDHORD_TLS_KEY", "WAILS_SERVER_HOST", "WAILS_SERVER_PORT"} {
		t.Setenv(k, "")
	}
	write("server:\n  host: localhost\n  port: 8123\n")
	got, e := Run(nil, "dev")
	if e != nil || got.Dir != dir || got.Port != 8123 || got.Host != "localhost" {
		t.Fatal(got, e)
	}
	t.Setenv("WAILS_SERVER_PORT", "9100")
	got, e = Run(nil, "dev")
	if e != nil || got.Port != 9100 {
		t.Fatal(got, e)
	}
	got, e = Run([]string{"--port", "9101"}, "dev")
	if e != nil || got.Port != 9101 {
		t.Fatal(got, e)
	}
	for _, args := range [][]string{{"--port", "0"}, {"--port", "99999"}, {"--tls-cert", "missing"}, {"--tls-key", "missing"}, {"--tls-cert", "missing", "--tls-key", "bad"}} {
		if _, e = Run(args, "dev"); e == nil {
			t.Fatal(args)
		}
	}
	for _, data := range []string{"server:\n  tls:\n    enabled: true\n", "unknown: true\n", "hosts: []\n---\norigins: []"} {
		write(data)
		if _, e = Run([]string{"config", "validate"}, "dev"); e == nil {
			t.Fatal(data)
		}
	}
}

func TestOfflineMigration(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "src")
	dst := filepath.Join(dir, "new")
	if err := os.Mkdir(src, 0700); err != nil {
		t.Fatal(err)
	}
	db := filepath.Join(src, "fealdhord.db")
	if err := os.WriteFile(db, []byte("snapshot"), 0600); err != nil {
		t.Fatal(err)
	}
	lock := flock.New(db + ".lock")
	if err := lock.Lock(); err != nil {
		t.Fatal(err)
	}
	args := []string{"data", "migrate", "--data-dir", src, "--to", dst}
	if _, e := Run(args, "dev"); e == nil {
		t.Fatal("运行中不应迁移")
	}
	if err := lock.Close(); err != nil {
		t.Fatal(err)
	}
	if _, e := Run(args, "dev"); e != nil {
		t.Fatal(e)
	}
	if _, e := Run(args, "dev"); e == nil {
		t.Fatal("覆盖目标")
	}
	if e := migrate(src, filepath.Join(src, "nested")); e == nil {
		t.Fatal("递归复制")
	}
	for _, base := range []string{src, dst} {
		if b, e := os.ReadFile(filepath.Join(base, "fealdhord.db")); e != nil || string(b) != "snapshot" {
			t.Fatal(e)
		}
	}
}
