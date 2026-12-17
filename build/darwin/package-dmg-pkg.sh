#!/usr/bin/env bash
set -euo pipefail

APP_PATH="${1:?missing .app path}"
VERSION="${2:?missing version tag (e.g. v0.1.0-alpha.54)}"
ARCH_LABEL="${3:?missing arch label (arm64|amd64|universal)}"
OUT_DIR="${4:?missing output dir}"

mkdir -p "$OUT_DIR"

SHORT_VER="${VERSION#v}"
BASE_VER="$(echo "$SHORT_VER" | sed -E 's/-.*$//')"
PRE_NUM="$(echo "$SHORT_VER" | sed -nE 's/^.*[^0-9]([0-9]+)$/\1/p')"
if [ -n "$PRE_NUM" ] && [[ "$SHORT_VER" == *-* ]]; then
  BUNDLE_VER="${BASE_VER}.${PRE_NUM}"
else
  BUNDLE_VER="${BASE_VER}"
fi

# 统一将应用包命名为「折栈.app」，写入真实版本号并重新 ad-hoc 签名
STAGE_BUNDLE_DIR="bin/bundle-stage-${ARCH_LABEL}"
rm -rf "$STAGE_BUNDLE_DIR"
mkdir -p "$STAGE_BUNDLE_DIR"
NAMED_APP="${STAGE_BUNDLE_DIR}/折栈.app"
cp -R "$APP_PATH" "$NAMED_APP"

PLIST="${NAMED_APP}/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString ${SHORT_VER}" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion ${BUNDLE_VER}" "$PLIST"
codesign --force --deep --sign - "$NAMED_APP"
codesign --verify --deep --strict "$NAMED_APP"

ZIP_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.app.zip"
DMG_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.dmg"
PKG_OUT="${OUT_DIR}/Fealdhord-${VERSION}-macos-${ARCH_LABEL}.pkg"

# 1. .app.zip
ditto -c -k --keepParent "$NAMED_APP" "$ZIP_OUT"

# 2. .dmg（含 /Applications 拖拽快捷方式）
DMG_STAGE="bin/dmg-stage-${ARCH_LABEL}"
rm -rf "$DMG_STAGE"
mkdir -p "$DMG_STAGE"
cp -R "$NAMED_APP" "$DMG_STAGE/"
ln -s /Applications "$DMG_STAGE/Applications"
hdiutil create -volname "折栈 ${VERSION}" -srcfolder "$DMG_STAGE" -ov -format UDZO "$DMG_OUT"
rm -rf "$DMG_STAGE"

# 3. .pkg（禁用 Bundle Relocation，始终安装至 /Applications）
PKG_ROOT="bin/pkg-root-${ARCH_LABEL}"
COMP_PLIST="bin/pkg-component-${ARCH_LABEL}.plist"
COMPONENT_PKG="bin/fealdhord-component-${ARCH_LABEL}.pkg"
rm -rf "$PKG_ROOT" "$COMP_PLIST" "$COMPONENT_PKG"
mkdir -p "$PKG_ROOT"
cp -R "$NAMED_APP" "$PKG_ROOT/"

pkgbuild --analyze --root "$PKG_ROOT" "$COMP_PLIST"
/usr/libexec/PlistBuddy -c "Set :0:BundleIsRelocatable false" "$COMP_PLIST"

pkgbuild \
  --root "$PKG_ROOT" \
  --component-plist "$COMP_PLIST" \
  --install-location /Applications \
  --identifier "io.fealdhord.desktop" \
  --version "${BUNDLE_VER}" \
  "$COMPONENT_PKG"

productbuild \
  --package "$COMPONENT_PKG" \
  "$PKG_OUT"

rm -rf "$PKG_ROOT" "$COMP_PLIST" "$COMPONENT_PKG" "$STAGE_BUNDLE_DIR"
