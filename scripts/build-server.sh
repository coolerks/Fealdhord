#!/bin/sh
# Wails 3.0.0 的 Assets.Middleware 不覆盖事件和流，构建时在总入口安装同一个守卫。
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
go mod download github.com/wailsapp/wails/v3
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
test -s frontend/dist/index.html || { echo '请先执行 npm --prefix frontend run build' >&2; exit 1; }
# 固定本轮嵌入的资源，避免桌面开发服务器同时重建 dist 造成跨平台产物不一致。
mkdir -p "$tmp/project/frontend/src/i18n/locales" "$tmp/project/build/windows"
cp -R frontend/dist "$tmp/project/frontend/"
# internal/desktop 还依赖 Go 语言包及其 go:embed 资源，需保留模块内相对路径。
cp frontend/src/i18n/*.go "$tmp/project/frontend/src/i18n/"
cp frontend/src/i18n/locales/*.json "$tmp/project/frontend/src/i18n/locales/"
cp *.go go.mod go.sum "$tmp/project/"
cp build/appicon.png build/tray-template.png build/tray-contrast.png "$tmp/project/build/"
cp build/windows/appicon.png "$tmp/project/build/windows/"
ln -s "$PWD/internal" "$tmp/project/internal"
ln -s "$PWD/migrations" "$tmp/project/migrations"
build_target() {
  case "$1" in /*) output="$1" ;; *) output="$PWD/$1" ;; esac
  flags="-s -w"
  if [ -n "${VERSION:-}" ]; then
    flags="$flags -X github.com/coolerks/Fealdhord/internal/app.version=${VERSION#v}"
  fi
  go build -C "$tmp/project" -modfile="$tmp/server.mod" -tags server -ldflags="$flags" -o "$output" .
}
if [ "${1:-}" = "--all" ]; then
  dest=${2:-bin/server}
  mkdir -p "$dest"
  export CGO_ENABLED=0
  for target in linux-arm64 linux-amd64 darwin-arm64 darwin-amd64 windows-amd64; do
    export GOOS=${target%-*} GOARCH=${target#*-}
    suffix=""
    if [ "$GOOS" = windows ]; then suffix=.exe; fi
    echo "构建 $target"
    build_target "$dest/Fealdhord-server-$target$suffix"
  done
else
  build_target "${1:-fealdhord-server}"
fi
