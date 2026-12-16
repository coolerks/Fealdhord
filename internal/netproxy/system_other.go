//go:build !darwin && !windows

package netproxy

func detectSystemProxy() systemProxySnapshot {
	return systemProxySnapshot{fromEnv: true}
}
