#!/usr/bin/env bash
set -euo pipefail

APP_PATH="${1:?missing .app path}"
VERSION="${2:?missing version tag (e.g. v0.1.0-alpha.54)}"
ARCH_LABEL="${3:?missing arch label (arm64|amd64|universal)}"
OUT_DIR="${4:?missing output dir}"

mkdir -p "$OUT_DIR"

ZIP_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.app.zip"
DMG_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.dmg"
PKG_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.pkg"

# 1. .app.zip
ditto -c -k --keepParent "$APP_PATH" "$ZIP_OUT"

# 2. .dmg（含 /Applications 拖拽快捷方式）
DMG_STAGE="bin/dmg-stage-${ARCH_LABEL}"
rm -rf "$DMG_STAGE"
mkdir -p "$DMG_STAGE"
cp -R "$APP_PATH" "$DMG_STAGE/"
ln -s /Applications "$DMG_STAGE/Applications"
hdiutil create -volname "Fealdhord ${VERSION}" -srcfolder "$DMG_STAGE" -ov -format UDZO "$DMG_OUT"
rm -rf "$DMG_STAGE"

# 3. .pkg（安装到 /Applications）
COMPONENT_PKG="bin/fealdhord-component-${ARCH_LABEL}.pkg"
rm -f "$COMPONENT_PKG"
pkgbuild \
  --component "$APP_PATH" \
  --install-location /Applications \
  --identifier "io.fealdhord.desktop" \
  --version "${VERSION#v}" \
  "$COMPONENT_PKG"

productbuild \
  --package "$COMPONENT_PKG" \
  "$PKG_OUT"
rm -f "$COMPONENT_PKG"
