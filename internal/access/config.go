package access

import (
	"bytes"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"

	"go.yaml.in/yaml/v4"
	"golang.org/x/crypto/bcrypt"
)

// FileConfig 只由本机读取，浏览器只能修改 Rules。
type FileConfig struct {
	Rules  `yaml:",inline"`
	Server Listener `yaml:"server,omitempty"`
}
type Listener struct {
	Host string `yaml:"host,omitempty"`
	Port *int   `yaml:"port,omitempty"`
	TLS  struct {
		Enabled  *bool  `yaml:"enabled,omitempty"`
		CertFile string `yaml:"cert_file,omitempty"`
		KeyFile  string `yaml:"key_file,omitempty"`
	} `yaml:"tls,omitempty"`
}

func readConfig(dir string) (FileConfig, error) {
	var cfg FileConfig
	data, err := os.ReadFile(filepath.Join(dir, "server.yaml"))
	if err != nil {
		return cfg, err
	}
	d := yaml.NewDecoder(bytes.NewReader(data))
	d.KnownFields(true)
	if err = d.Decode(&cfg); err != nil {
		return cfg, err
	}
	if d.Decode(new(any)) != io.EOF {
		return cfg, errors.New("server.yaml 只能包含一个配置文档")
	}
	return cfg, nil
}
func LoadConfig(dir string) (FileConfig, error) {
	cfg, err := readConfig(dir)
	if errors.Is(err, os.ErrNotExist) {
		return FileConfig{Rules: Rules{Hosts: []string{}, Origins: []string{}}}, nil
	}
	if err == nil && !cfg.valid() {
		err = errors.New("访问规则无效")
	}
	return cfg, err
}
func (cfg FileConfig) save(dir string) error {
	data, err := yaml.Marshal(cfg)
	if err != nil {
		return err
	}
	return writeFile(dir, "server.yaml", data, false)
}

// ResetRules 在服务停止后执行，保留端口与证书，即使原白名单的值无效也可恢复。
func ResetRules(dir string) error {
	cfg, err := readConfig(dir)
	if err != nil {
		return err
	}
	cfg.Rules = Rules{Hosts: []string{}, Origins: []string{}}
	return cfg.save(dir)
}
func ResetPassword(dir string, password []byte) error {
	if len(password) > 72 || strings.TrimSpace(string(password)) == "" {
		return errors.New("密码为空或超过 72 字节")
	}
	path := filepath.Join(dir, "password.hash")
	if _, err := os.Stat(path); err != nil {
		return err
	}
	hash, err := bcrypt.GenerateFromPassword(password, bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	return writeFile(dir, "password.hash", hash, false)
}
