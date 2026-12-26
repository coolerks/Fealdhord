#!/bin/sh
# Wails 3.0.0 的 Assets.Middleware 不覆盖事件和流，构建时在总入口安装同一个守卫。
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
src=$(go list -m -f '{{.Dir}}' github.com/wailsapp/wails/v3)/pkg/application/application_server.go
cp -R "${src%/pkg/application/application_server.go}" "$tmp/wails"
chmod -R u+w "$tmp/wails"
cp go.mod "$tmp/server.mod"
cp go.sum "$tmp/server.sum"
go mod edit -modfile="$tmp/server.mod" -replace=github.com/wailsapp/wails/v3="$tmp/wails"
src="$tmp/wails/pkg/application/application_server.go"
python3 - "$src" "$tmp" <<'PY'
import pathlib, sys
src, tmp = map(pathlib.Path, sys.argv[1:])
code = src.read_text()
needle = 'handler := h.createHandler()'
if code.count(needle) != 1:
    sys.exit('Wails 入口已变化，请复核鉴权覆盖范围')
out = src
out.write_text(code.replace(needle, 'handler := wrapServer(h.createHandler())') + '''
var wrapServer func(http.Handler) http.Handler
var allowWebMethod func(any,string)bool
func (a *App) SetServerGuard(f func(http.Handler) http.Handler, allow func(any,string)bool) { wrapServer = f; allowWebMethod = allow }
''')
binding = src.with_name('bindings.go')
code = binding.read_text()
needle = 'if internalServiceMethods[methodName] {'
if code.count(needle) != 1:
    sys.exit('Wails 绑定注册已变化，请复核服务端方法白名单')
binding.write_text(code.replace(needle,'if !allowWebMethod(namedValue.Interface(),methodName) || internalServiceMethods[methodName] {'))
PY
go build -modfile="$tmp/server.mod" -tags server -o "${1:-fealdhord-server}" .
