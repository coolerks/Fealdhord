package marketplace

import (
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type runtimeProbe struct {
	mu    sync.RWMutex
	cache map[string]probeEntry
}

type probeEntry struct {
	available bool
	checkedAt time.Time
}

const runtimeProbeTTL = 2 * time.Minute

func newRuntimeProbe() *runtimeProbe {
	return &runtimeProbe{cache: make(map[string]probeEntry)}
}

// Available 检查给定可执行命令（如 npx/uvx/docker/node/python3）是否在 PATH 中可用。
func (p *runtimeProbe) Available(command string) bool {
	cmd := strings.TrimSpace(command)
	if cmd == "" {
		return false
	}
	// 仅取可执行名本身
	base := filepath.Base(cmd)
	now := time.Now()

	p.mu.RLock()
	entry, ok := p.cache[base]
	p.mu.RUnlock()
	if ok && now.Sub(entry.checkedAt) < runtimeProbeTTL {
		return entry.available
	}

	_, err := exec.LookPath(cmd)
	available := err == nil

	p.mu.Lock()
	p.cache[base] = probeEntry{available: available, checkedAt: now}
	p.mu.Unlock()
	return available
}
