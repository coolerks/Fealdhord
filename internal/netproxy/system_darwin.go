//go:build darwin

package netproxy

import (
	"context"
	"os/exec"
	"time"
)

func detectSystemProxy() systemProxySnapshot {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	out, err := exec.CommandContext(ctx, "/usr/sbin/scutil", "--proxy").Output()
	if err != nil {
		return systemProxySnapshot{}
	}
	return parseScutilProxy(string(out))
}
