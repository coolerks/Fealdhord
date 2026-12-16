//go:build windows

package netproxy

import (
	"golang.org/x/sys/windows/registry"
)

func detectSystemProxy() systemProxySnapshot {
	key, err := registry.OpenKey(
		registry.CURRENT_USER,
		`Software\Microsoft\Windows\CurrentVersion\Internet Settings`,
		registry.QUERY_VALUE,
	)
	if err != nil {
		return systemProxySnapshot{}
	}
	defer key.Close()

	enabled, _, err := key.GetIntegerValue("ProxyEnable")
	if err != nil || enabled == 0 {
		return systemProxySnapshot{}
	}
	server, _, err := key.GetStringValue("ProxyServer")
	if err != nil {
		return systemProxySnapshot{}
	}
	override, _, _ := key.GetStringValue("ProxyOverride")
	return parseWindowsProxy(server, override)
}
