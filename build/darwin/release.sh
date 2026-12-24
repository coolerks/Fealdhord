#!/usr/bin/env bash
set -euo pipefail

mkdir -p bin/release
ldflags="-X ${APP_PKG}.version=${VERSION#v} -X ${APP_PKG}.installKind=app_bundle -s -w -extldflags=-mmacosx-version-min=13.0"
for arch in arm64 amd64; do
  GOARCH="$arch" go build -tags production,devtools,private_mac_apis -trimpath -ldflags="$ldflags" -o "bin/Fealdhord-$arch" .
done
lipo -create bin/Fealdhord-arm64 bin/Fealdhord-amd64 -output bin/Fealdhord-universal

for arch in arm64 amd64 universal; do
  cp "bin/Fealdhord-$arch" bin/Fealdhord
  "$(go env GOPATH)/bin/wails3" task bundle:mac OUTPUT_DIR=bin
  binary=bin/Fealdhord.app/Contents/MacOS/Fealdhord
  slices=$(lipo -archs "$binary")
  case "$arch:$slices" in
    arm64:arm64|amd64:x86_64|"universal:arm64 x86_64"|"universal:x86_64 arm64") ;;
    *) echo "::error::$arch 架构不匹配，实际为 $slices"; exit 1 ;;
  esac
  # AppKit 根据链接 SDK 选择窗口样式，逐架构检查最终应用。
  for slice in $slices; do
    sdk=$(xcrun vtool -arch "$slice" -show-build "$binary" | awk '$1 == "sdk" {print $2}')
    echo "$slice macOS SDK: $sdk"
    if [[ ! "$sdk" =~ ^[0-9]+([.][0-9]+)*$ ]] || (( ${sdk%%.*} < 26 )); then
      echo "::error::$slice 需要链接 macOS SDK 26 或更高版本"
      exit 1
    fi
  done
  bash build/darwin/package-dmg-pkg.sh bin/Fealdhord.app "$VERSION" "$arch" bin/release
done
