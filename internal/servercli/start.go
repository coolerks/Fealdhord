// Package servercli 处理无窗口进程的启动和离线维护。
package servercli

import (
	"bufio"
	"bytes"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
	_ "time/tzdata"

	"github.com/coolerks/Fealdhord/internal/access"
	"github.com/gofrs/flock"
	"golang.org/x/term"
)

type Options struct {
	Dir, Host, Cert, Key string
	Port                 int
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// Run 返回空目录表示已完成维护命令，不能再打开数据库。
func Run(args []string, version string) (Options, error) {
	var zero Options
	command := "serve"
	if len(args) > 0 && !strings.HasPrefix(args[0], "-") {
		command, args = args[0], args[1:]
		switch command {
		case "admin", "security", "config", "data":
			if len(args) == 0 {
				return zero, errors.New("缺少子命令，请使用 --help")
			}
			command += " " + args[0]
			args = args[1:]
		}
	}
	fs := flag.NewFlagSet("fealdhord-server", flag.ContinueOnError)
	fs.Usage = func() {
		fmt.Fprintln(fs.Output(), "用法：fealdhord-server [serve | config validate | admin reset-password | security reset-access | data migrate | healthcheck] [选项]")
		fs.PrintDefaults()
	}
	root := fs.String("data-dir", env("FEALDHORD_DATA_DIR", "data"), "数据目录")
	host := fs.String("host", env("WAILS_SERVER_HOST", ""), "监听地址")
	port := fs.String("port", env("WAILS_SERVER_PORT", ""), "监听端口")
	cert := fs.String("tls-cert", env("FEALDHORD_TLS_CERT", ""), "TLS 证书文件")
	key := fs.String("tls-key", env("FEALDHORD_TLS_KEY", ""), "TLS 私钥文件")
	to := fs.String("to", "", "迁移目标目录（必须不存在）")
	show := fs.Bool("version", false, "显示版本")
	if err := fs.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return zero, nil
		}
		return zero, err
	}
	if *show {
		fmt.Println(version)
		return zero, nil
	}
	if fs.NArg() != 0 || *root == "" || (*to != "" && command != "data migrate") {
		return zero, errors.New("参数无效，请使用 --help")
	}
	dir, err := filepath.Abs(*root)
	if err != nil {
		return zero, err
	}
	configDir := filepath.Join(dir, "config")
	switch command {
	case "admin reset-password", "security reset-access", "data migrate":
		if _, err = os.Stat(filepath.Join(dir, "fealdhord.db")); err != nil {
			return zero, err
		}
		lock := flock.New(filepath.Join(dir, "fealdhord.db.lock"))
		ok, err := lock.TryLock()
		if err != nil {
			return zero, err
		}
		if !ok {
			return zero, errors.New("维护前请停止服务")
		}
		defer lock.Close()
		switch command {
		case "admin reset-password":
			var pw []byte
			pw, err = password()
			if err == nil {
				err = access.ResetPassword(configDir, pw)
			}
			clear(pw)
		case "security reset-access":
			err = access.ResetRules(configDir)
		case "data migrate":
			err = migrate(dir, *to)
		}
		if err == nil {
			slog.Info("离线维护完成", "component", "server", "command", command)
		}
		return zero, err
	case "serve", "config validate", "healthcheck":
	default:
		return zero, errors.New("未知命令，请使用 --help")
	}
	cfg, err := access.LoadConfig(configDir)
	if err != nil {
		return zero, err
	}
	s := cfg.Server
	opt := Options{Dir: dir, Host: s.Host, Port: 8080}
	if opt.Host == "" {
		opt.Host = "127.0.0.1"
	}
	if *host != "" {
		opt.Host = *host
	}
	if opt.Host != "localhost" && net.ParseIP(opt.Host) == nil {
		return zero, errors.New("监听地址须为 IP 或 localhost")
	}
	if s.Port != nil {
		opt.Port = *s.Port
	}
	if *port != "" {
		opt.Port, err = strconv.Atoi(*port)
	}
	if err != nil || opt.Port < 1 || opt.Port > 65535 {
		return zero, errors.New("端口必须为 1 至 65535")
	}
	enabled := s.TLS.CertFile != "" || s.TLS.KeyFile != ""
	if s.TLS.Enabled != nil {
		enabled = *s.TLS.Enabled
	}
	if enabled || *cert != "" || *key != "" {
		opt.Cert, opt.Key = s.TLS.CertFile, s.TLS.KeyFile
		if *cert != "" {
			opt.Cert = *cert
		}
		if *key != "" {
			opt.Key = *key
		}
		if opt.Cert == "" || opt.Key == "" {
			return zero, errors.New("启用 HTTPS 需要证书与私钥")
		}
		if _, err = tls.LoadX509KeyPair(opt.Cert, opt.Key); err != nil {
			return zero, fmt.Errorf("证书或私钥无效: %w", err)
		}
	}
	if command == "config validate" {
		fmt.Println("服务端配置有效")
		return zero, nil
	}
	if command == "healthcheck" {
		return zero, probe(opt, cfg.Hosts)
	}
	return opt, nil
}

func password() ([]byte, error) {
	fd := int(os.Stdin.Fd())
	if !term.IsTerminal(fd) {
		b, err := bufio.NewReader(io.LimitReader(os.Stdin, 75)).ReadBytes('\n')
		if err != nil && err != io.EOF {
			return nil, err
		}
		return bytes.TrimSuffix(bytes.TrimSuffix(b, []byte("\n")), []byte("\r")), nil
	}
	read := func(prompt string) ([]byte, error) {
		fmt.Fprint(os.Stderr, prompt)
		b, e := term.ReadPassword(fd)
		fmt.Fprintln(os.Stderr)
		return b, e
	}
	a, err := read("新密码：")
	if err != nil {
		return nil, err
	}
	b, err := read("确认密码：")
	defer clear(b)
	if err != nil || !bytes.Equal(a, b) {
		clear(a)
		return nil, errors.New("两次密码不一致")
	}
	return a, nil
}

func probe(opt Options, hosts []string) error {
	host := opt.Host
	if host == "0.0.0.0" {
		host = "127.0.0.1"
	} else if host == "::" {
		host = "::1"
	}
	transport := &http.Transport{DisableKeepAlives: true}
	scheme := "http"
	if opt.Cert != "" {
		scheme = "https"
		pair, err := tls.LoadX509KeyPair(opt.Cert, opt.Key)
		if err != nil {
			return err
		}
		leaf, err := x509.ParseCertificate(pair.Certificate[0])
		if err != nil {
			return err
		}
		roots := x509.NewCertPool()
		roots.AddCert(leaf)
		name := host
		if len(leaf.DNSNames) > 0 {
			name = strings.Replace(leaf.DNSNames[0], "*.", "health.", 1)
		} else if len(leaf.IPAddresses) > 0 {
			name = leaf.IPAddresses[0].String()
		}
		transport.TLSClientConfig = &tls.Config{RootCAs: roots, ServerName: name, MinVersion: tls.VersionTLS12}
	}
	req, err := http.NewRequest("GET", scheme+"://"+net.JoinHostPort(host, strconv.Itoa(opt.Port))+"/health", nil)
	if err != nil {
		return err
	}
	if len(hosts) > 0 {
		req.Host = hosts[0]
	}
	client := http.Client{Timeout: 4 * time.Second, Transport: transport, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	b, err := io.ReadAll(io.LimitReader(resp.Body, 128))
	if err != nil || resp.StatusCode != 200 || string(b) != `{"status":"ok"}` {
		return errors.New("健康检查失败")
	}
	return nil
}
