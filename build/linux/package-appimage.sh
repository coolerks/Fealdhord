#!/usr/bin/env bash
set -euo pipefail

BINARY="${1:?missing binary path}"
ARCH="${2:?missing arch (amd64|arm64)}"
OUT_FILE="${3:?missing output AppImage path}"

APPDIR="bin/AppDir-${ARCH}"
rm -rf "$APPDIR"
mkdir -p "$APPDIR/usr/bin" "$APPDIR/usr/share/applications" "$APPDIR/usr/share/icons/hicolor/256x256/apps"

install -m 0755 "$BINARY" "$APPDIR/usr/bin/Fealdhord"
sed 's|^Exec=.*|Exec=Fealdhord|' build/linux/Fealdhord.desktop > "$APPDIR/io.fealdhord.desktop"
chmod 0644 "$APPDIR/io.fealdhord.desktop"
install -m 0644 "$APPDIR/io.fealdhord.desktop" "$APPDIR/usr/share/applications/io.fealdhord.desktop"
install -m 0644 bin/icons/hicolor/256x256/apps/io.fealdhord.png "$APPDIR/io.fealdhord.png"
install -m 0644 bin/icons/hicolor/256x256/apps/io.fealdhord.png "$APPDIR/usr/share/icons/hicolor/256x256/apps/io.fealdhord.png"

cat > "$APPDIR/AppRun" <<'EOF'
#!/usr/bin/env sh
HERE="$(dirname "$(readlink -f "${0}")")"
exec "${HERE}/usr/bin/Fealdhord" "$@"
EOF
chmod 0755 "$APPDIR/AppRun"

TOOL_ARCH="x86_64"
if [ "$ARCH" = "arm64" ]; then
  TOOL_ARCH="aarch64"
fi

TOOL_BIN="bin/appimagetool-${TOOL_ARCH}.AppImage"
if [ ! -x "$TOOL_BIN" ]; then
  curl -fsSL -o "$TOOL_BIN" "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-${TOOL_ARCH}.AppImage"
  chmod +x "$TOOL_BIN"
fi

ARCH="$TOOL_ARCH" APPIMAGE_EXTRACT_AND_RUN=1 "$TOOL_BIN" "$APPDIR" "$OUT_FILE"
