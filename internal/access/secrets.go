package access

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"github.com/zalando/go-keyring"
	"os"
	"path/filepath"
)

// Secrets 仅用于无系统钥匙串的服务端。密钥独立于数据库，不随数据库备份迁移。
type Secrets struct {
	dir  string
	aead cipher.AEAD
}

func (g *Gate) Secrets() (*Secrets, error) {
	path := filepath.Join(g.dir, "credentials.key")
	key, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		entries, readErr := os.ReadDir(g.dir)
		if readErr != nil {
			return nil, readErr
		}
		for _, entry := range entries {
			if filepath.Ext(entry.Name()) == ".secret" {
				return nil, errors.New("凭据密钥缺失")
			}
		}
		key = randomBytes()
		err = g.write("credentials.key", key, true)
	}
	if err != nil {
		return nil, err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	aead, err := cipher.NewGCMWithRandomNonce(block)
	if err != nil {
		return nil, err
	}
	return &Secrets{g.dir, aead}, nil
}
func secretName(ref string) string {
	sum := sha256.Sum256([]byte(ref))
	return hex.EncodeToString(sum[:]) + ".secret"
}
func (s *Secrets) Get(ref string) (string, error) {
	b, e := os.ReadFile(filepath.Join(s.dir, secretName(ref)))
	if errors.Is(e, os.ErrNotExist) {
		return "", keyring.ErrNotFound
	}
	if e != nil {
		return "", e
	}
	raw, e := s.aead.Open(nil, nil, b, []byte(ref))
	return string(raw), e
}
func (s *Secrets) Set(ref, value string) error {
	return writeFile(s.dir, secretName(ref), s.aead.Seal(nil, nil, []byte(value), []byte(ref)), false)
}
func (s *Secrets) Delete(ref string) error {
	e := os.Remove(filepath.Join(s.dir, secretName(ref)))
	if errors.Is(e, os.ErrNotExist) {
		return keyring.ErrNotFound
	}
	return e
}
