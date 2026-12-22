#!/usr/bin/env bash
set -euo pipefail

# Build macOS .dmg installers for:
#   1. TypeHuman CLI & Compiler (TypeHuman-macos-arm64.dmg)
#   2. TypeHuman VS Code Extension (TypeHuman-VSCode-macos.dmg)
#
# Each .dmg contains a native macOS .pkg wizard (Welcome -> Read Me -> License/Terms -> Install)
# with the TypeHuman (.th) logo and custom volume icon.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR_RAW="${1:-$ROOT_DIR/dist-macos}"
mkdir -p "$OUT_DIR_RAW"
OUT_DIR="$(cd "$OUT_DIR_RAW" && pwd)"
BINARY_PATH="${2:-}"
if [ -n "$BINARY_PATH" ]; then
  BINARY_PATH="$(cd "$(dirname "$BINARY_PATH")" && pwd)/$(basename "$BINARY_PATH")"
fi
VERSION="$(node -p "require('$ROOT_DIR/package.json').version")"

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/typehuman-dmg.XXXXXX")"
trap 'rm -rf "$WORK_DIR"' EXIT

echo "==> Generating TypeHuman (.th) logo & installer graphics..."
ASSETS_DIR="$WORK_DIR/assets"
mkdir -p "$ASSETS_DIR"

python3 - "$ASSETS_DIR" << 'PY'
import os
import struct
import sys
import zlib

out_dir = sys.argv[1]

def write_png(path, width, height, rgba_bytes):
    def chunk(tag, data):
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 6)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", idat))
        f.write(chunk(b"IEND", b""))

# 5x7 bitmap font for '.', 't', 'h'
GLYPHS = {
    ".": [
        "000",
        "000",
        "000",
        "000",
        "000",
        "110",
        "110",
    ],
    "t": [
        "0100",
        "0100",
        "1111",
        "0100",
        "0100",
        "0101",
        "0010",
    ],
    "h": [
        "1000",
        "1000",
        "1110",
        "1001",
        "1001",
        "1001",
        "1001",
    ],
}

def draw_badge(buf, img_w, img_h, bx, by, bw, bh, radius, border):
    bg = (23, 23, 23, 255)
    bd = (68, 68, 68, 255)
    fg = (250, 250, 250, 255)

    def set_px(x, y, color):
        if 0 <= x < img_w and 0 <= y < img_h:
            i = (y * img_w + x) * 4
            buf[i : i + 4] = bytes(color)

    # Rounded rectangle badge
    for y in range(by, by + bh):
        for x in range(bx, bx + bw):
            lx = x - bx
            ly = y - by
            cx = min(max(lx, radius), bw - 1 - radius)
            cy = min(max(ly, radius), bh - 1 - radius)
            dx = lx - cx
            dy = ly - cy
            dist2 = dx * dx + dy * dy
            if dist2 <= radius * radius:
                in_inner = (
                    border <= lx < bw - border
                    and border <= ly < bh - border
                )
                if in_inner:
                    icx = min(max(lx, radius), bw - 1 - radius)
                    icy = min(max(ly, radius), bh - 1 - radius)
                    id2 = (lx - icx) ** 2 + (ly - icy) ** 2
                    if id2 <= max(1, radius - border) ** 2:
                        set_px(x, y, bg)
                    else:
                        set_px(x, y, bd)
                else:
                    set_px(x, y, bd)

    # Draw ".th" centered inside badge
    scale = max(4, bw // 28)
    gap = scale
    glyphs = [GLYPHS["."], GLYPHS["t"], GLYPHS["h"]]
    total_w = sum(len(g[0]) * scale for g in glyphs) + gap * (len(glyphs) - 1)
    total_h = 7 * scale
    sx = bx + (bw - total_w) // 2
    sy = by + (bh - total_h) // 2
    cur_x = sx
    for g in glyphs:
        gw = len(g[0])
        for row_i, row in enumerate(g):
            for col_i, ch in enumerate(row):
                if ch == "1":
                    for py in range(sy + row_i * scale, sy + (row_i + 1) * scale):
                        for px in range(cur_x + col_i * scale, cur_x + (col_i + 1) * scale):
                            set_px(px, py, fg)
        cur_x += gw * scale + gap

# 1. 512x512 App / Volume Icon
icon_buf = bytearray(512 * 512 * 4)
draw_badge(icon_buf, 512, 512, 24, 24, 464, 464, 92, 10)
write_png(os.path.join(out_dir, "logo-512.png"), 512, 512, icon_buf)

# 2. 620x420 Installer.app background (badge in bottom-left sidebar)
bg_buf = bytearray(620 * 420 * 4)
draw_badge(bg_buf, 620, 420, 26, 264, 120, 120, 24, 3)
write_png(os.path.join(out_dir, "installer-bg.png"), 620, 420, bg_buf)
PY

# Convert 512x512 PNG into .icns
ICONSET="$WORK_DIR/TypeHuman.iconset"
mkdir -p "$ICONSET"
sips -z 16 16     "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_16x16.png" >/dev/null
sips -z 32 32     "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_16x16@2x.png" >/dev/null
sips -z 32 32     "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_32x32.png" >/dev/null
sips -z 64 64     "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_32x32@2x.png" >/dev/null
sips -z 128 128   "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_128x128.png" >/dev/null
sips -z 256 256   "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_128x128@2x.png" >/dev/null
sips -z 256 256   "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_256x256.png" >/dev/null
sips -z 512 512   "$ASSETS_DIR/logo-512.png" --out "$ICONSET/icon_256x256@2x.png" >/dev/null
cp "$ASSETS_DIR/logo-512.png" "$ICONSET/icon_512x512.png"
iconutil -c icns "$ICONSET" -o "$ASSETS_DIR/TypeHuman.icns"

# Ensure CLI binary exists
if [ -z "$BINARY_PATH" ]; then
  echo "==> Compiling TypeHuman CLI binary..."
  BINARY_PATH="$WORK_DIR/th-macos-arm64"
  (cd "$WORK_DIR" && bun build "$ROOT_DIR/packages/thc/src/cli.ts" --compile --outfile "$BINARY_PATH")
fi

# Helper to build a DMG with custom .VolumeIcon.icns
create_dmg() {
  local vol_name="$1"
  local src_dir="$2"
  local out_dmg="$3"

  cp "$ASSETS_DIR/TypeHuman.icns" "$src_dir/.VolumeIcon.icns"
  if command -v SetFile >/dev/null 2>&1; then
    SetFile -a C "$src_dir" || true
  fi
  local size_mb
  size_mb=$(( $(du -sm "$src_dir" | awk '{print $1}') + 32 ))
  hdiutil create -volname "$vol_name" -srcfolder "$src_dir" -fs HFS+ -size "${size_mb}m" -ov -format UDZO "$out_dmg" >/dev/null
}

# ------------------------------------------------------------------------------
# 1. Build TypeHuman CLI & Compiler .dmg (with interactive .pkg installer)
# ------------------------------------------------------------------------------
echo "==> Building TypeHuman-macos-arm64.dmg..."
CLI_WORK="$WORK_DIR/cli"
mkdir -p \
  "$CLI_WORK/root/usr/local/bin" \
  "$CLI_WORK/root/etc/paths.d" \
  "$CLI_WORK/root/Applications/TypeHuman.app/Contents/MacOS" \
  "$CLI_WORK/root/Applications/TypeHuman.app/Contents/Resources" \
  "$CLI_WORK/scripts" \
  "$CLI_WORK/resources" \
  "$CLI_WORK/dmg"

cp "$BINARY_PATH" "$CLI_WORK/root/usr/local/bin/th"
chmod 755 "$CLI_WORK/root/usr/local/bin/th"
ln -sf /usr/local/bin/th "$CLI_WORK/root/usr/local/bin/typehuman"
echo "/usr/local/bin" > "$CLI_WORK/root/etc/paths.d/typehuman"

# Bundle TypeHuman.app (launches local TypeHuman Studio IDE + Terminal runner)
cp "$ASSETS_DIR/TypeHuman.icns" "$CLI_WORK/root/Applications/TypeHuman.app/Contents/Resources/TypeHuman.icns"
cat << EOF > "$CLI_WORK/root/Applications/TypeHuman.app/Contents/Info.plist"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>TypeHuman</string>
  <key>CFBundleDisplayName</key>
  <string>TypeHuman</string>
  <key>CFBundleIdentifier</key>
  <string>com.cedzlabs.typehuman.app</string>
  <key>CFBundleVersion</key>
  <string>${VERSION}</string>
  <key>CFBundleShortVersionString</key>
  <string>${VERSION}</string>
  <key>CFBundleExecutable</key>
  <string>TypeHuman</string>
  <key>CFBundleIconFile</key>
  <string>TypeHuman.icns</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
</dict>
</plist>
EOF

cat << 'EOF' > "$CLI_WORK/root/Applications/TypeHuman.app/Contents/MacOS/TypeHuman"
#!/bin/bash
if command -v osascript >/dev/null 2>&1; then
  osascript \
    -e 'tell application "Terminal" to do script "/usr/local/bin/th ide"' \
    -e 'tell application "Terminal" to activate' >/dev/null 2>&1 || /usr/local/bin/th ide
else
  /usr/local/bin/th ide
fi
EOF
chmod 755 "$CLI_WORK/root/Applications/TypeHuman.app/Contents/MacOS/TypeHuman"

cat << 'EOF' > "$CLI_WORK/scripts/postinstall"
#!/bin/bash
set -e
chmod 755 /usr/local/bin/th
ln -sf /usr/local/bin/th /usr/local/bin/typehuman
xattr -d com.apple.quarantine /usr/local/bin/th 2>/dev/null || true
xattr -dr com.apple.quarantine /Applications/TypeHuman.app 2>/dev/null || true
exit 0
EOF
chmod 755 "$CLI_WORK/scripts/postinstall"

cp "$ASSETS_DIR/installer-bg.png" "$CLI_WORK/resources/installer-bg.png"
cp "$ROOT_DIR/LICENSE" "$CLI_WORK/resources/license.txt"

cat << EOF > "$CLI_WORK/resources/welcome.html"
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #171717; line-height: 1.5;">
  <h2>Welcome to TypeHuman (.th) v${VERSION}</h2>
  <p>Developed by <strong>CedzLabs</strong> and maintained by <strong>Yakkshit</strong>.</p>
  <p>TypeHuman is a deterministic, human-first orchestration language that combines common-sense syntax, exact base-10 decimal math, OS capability sandboxes, cryptographic human provenance, and conflict-free polyglot bridges.</p>
  <p>Click <strong>Continue</strong> to review the installation details and accept the MIT license.</p>
</body>
</html>
EOF

cat << 'EOF' > "$CLI_WORK/resources/readme.html"
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #171717; line-height: 1.5;">
  <h3>What Will Be Installed</h3>
  <ul>
    <li><code>/Applications/TypeHuman.app</code> — Local TypeHuman Studio IDE &amp; Terminal launcher</li>
    <li><code>/usr/local/bin/th</code> and <code>/usr/local/bin/typehuman</code> — TypeHuman CLI, compiler, REPL, and IDE</li>
    <li><code>/etc/paths.d/typehuman</code> — Ensures <code>/usr/local/bin</code> is on your shell PATH</li>
  </ul>
  <h3>After Installation</h3>
  <p>Open <strong>TypeHuman.app</strong> from Applications, or open Terminal and run:</p>
  <pre style="background: #f4f4f5; padding: 10px; border-radius: 6px;">typehuman --version
th ide
th repl</pre>
  <p>Docs: <a href="https://typehuman.cedzlabs.com/doc">https://typehuman.cedzlabs.com/doc</a></p>
</body>
</html>
EOF

pkgbuild \
  --root "$CLI_WORK/root" \
  --scripts "$CLI_WORK/scripts" \
  --identifier "com.cedzlabs.typehuman.cli" \
  --version "$VERSION" \
  --install-location "/" \
  "$CLI_WORK/TypeHuman-component.pkg" >/dev/null

cat << EOF > "$CLI_WORK/distribution.xml"
<?xml version="1.0" encoding="utf-8"?>
<installer-gui-script minSpecVersion="2">
  <title>TypeHuman (.th) v${VERSION}</title>
  <organization>com.cedzlabs</organization>
  <domains enable_anywhere="false" enable_currentUserHome="false" enable_localSystem="true"/>
  <options customize="never" require-scripts="false" hostArchitectures="arm64,x86_64"/>
  <background file="installer-bg.png" mime-type="image/png" alignment="bottomleft" scaling="none"/>
  <background-darkAqua file="installer-bg.png" mime-type="image/png" alignment="bottomleft" scaling="none"/>
  <welcome file="welcome.html" mime-type="text/html"/>
  <readme file="readme.html" mime-type="text/html"/>
  <license file="license.txt" mime-type="text/plain"/>
  <choices-outline>
    <line choice="default">
      <line choice="com.cedzlabs.typehuman.cli"/>
    </line>
  </choices-outline>
  <choice id="default"/>
  <choice id="com.cedzlabs.typehuman.cli" visible="false">
    <pkg-ref id="com.cedzlabs.typehuman.cli"/>
  </choice>
  <pkg-ref id="com.cedzlabs.typehuman.cli" version="${VERSION}" onConclusion="none">TypeHuman-component.pkg</pkg-ref>
</installer-gui-script>
EOF

productbuild \
  --distribution "$CLI_WORK/distribution.xml" \
  --resources "$CLI_WORK/resources" \
  --package-path "$CLI_WORK" \
  "$CLI_WORK/dmg/Install TypeHuman.pkg" >/dev/null

cat << 'EOF' > "$CLI_WORK/dmg/README.txt"
TypeHuman (.th) — macOS Installer (Unsigned Community Build)

1. Double-click "Install TypeHuman.pkg" to launch the guided installer
   (Welcome -> Read Me -> Accept License -> Install).
2. If macOS Sequoia shows '"Install TypeHuman.pkg" Not Opened':
   - Click "Done"
   - Open System Settings -> Privacy & Security -> Security
   - Click "Open Anyway" next to "Install TypeHuman.pkg"
   (Or run in Terminal before opening: xattr -dr com.apple.quarantine ~/Downloads/TypeHuman-macos-arm64.dmg)
3. Verify in Terminal:
   th --version

Zero-warning npm alternative:
   npm install -g typehuman
EOF

create_dmg "TypeHuman" "$CLI_WORK/dmg" "$OUT_DIR/TypeHuman-macos-arm64.dmg"

# ------------------------------------------------------------------------------
# 2. Build VS Code Extension (.vsix) & TypeHuman-VSCode-macos.dmg
# ------------------------------------------------------------------------------
echo "==> Packaging vscode-typehuman-${VERSION}.vsix..."
VSIX_PATH="$OUT_DIR/vscode-typehuman-${VERSION}.vsix"
(
  cd "$ROOT_DIR/packages/vscode-typehuman"
  bunx @vscode/vsce package --no-dependencies --allow-missing-repository --out "$VSIX_PATH" >/dev/null
)

echo "==> Building TypeHuman-VSCode-macos.dmg..."
VSC_WORK="$WORK_DIR/vscode"
mkdir -p "$VSC_WORK/root/usr/local/share/typehuman" "$VSC_WORK/scripts" "$VSC_WORK/resources" "$VSC_WORK/dmg"

cp "$VSIX_PATH" "$VSC_WORK/root/usr/local/share/typehuman/vscode-typehuman.vsix"
cp "$VSIX_PATH" "$VSC_WORK/dmg/vscode-typehuman-${VERSION}.vsix"

cat << 'EOF' > "$VSC_WORK/scripts/postinstall"
#!/bin/bash
set -e
VSIX="/usr/local/share/typehuman/vscode-typehuman.vsix"
CONSOLE_USER="$(stat -f "%Su" /dev/console 2>/dev/null || true)"

install_for_bin() {
  local bin="$1"
  if [ -x "$bin" ]; then
    if [ -n "$CONSOLE_USER" ] && [ "$CONSOLE_USER" != "root" ]; then
      sudo -u "$CONSOLE_USER" "$bin" --install-extension "$VSIX" --force >/dev/null 2>&1 || true
    else
      "$bin" --install-extension "$VSIX" --force >/dev/null 2>&1 || true
    fi
  fi
}

install_for_bin "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"
install_for_bin "/Applications/Cursor.app/Contents/Resources/app/bin/cursor"
install_for_bin "/Applications/Antigravity.app/Contents/Resources/app/bin/antigravity"
install_for_bin "/usr/local/bin/code"
install_for_bin "/usr/local/bin/cursor"
install_for_bin "/usr/local/bin/antigravity"
exit 0
EOF
chmod 755 "$VSC_WORK/scripts/postinstall"

cp "$ASSETS_DIR/installer-bg.png" "$VSC_WORK/resources/installer-bg.png"
cp "$ROOT_DIR/LICENSE" "$VSC_WORK/resources/license.txt"

cat << EOF > "$VSC_WORK/resources/welcome.html"
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #171717; line-height: 1.5;">
  <h2>TypeHuman (.th) for VS Code &amp; Cursor v${VERSION}</h2>
  <p>Developed by <strong>CedzLabs</strong> and maintained by <strong>Yakkshit</strong>.</p>
  <p>Adds <code>.th</code> language support, math symbol auto-suggestor (π, ∑, ∫, ∂, √, ·), Time/Space complexity dropdowns, and provenance hints directly inside VS Code and Cursor.</p>
  <p>Click <strong>Continue</strong> to review and accept the MIT license.</p>
</body>
</html>
EOF

cat << 'EOF' > "$VSC_WORK/resources/readme.html"
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #171717; line-height: 1.5;">
  <h3>What Will Be Installed</h3>
  <ul>
    <li><code>/usr/local/share/typehuman/vscode-typehuman.vsix</code></li>
    <li>Automatically registers the extension in <strong>Visual Studio Code</strong> and <strong>Cursor</strong> if installed in <code>/Applications</code>.</li>
  </ul>
  <p>You can also install the included <code>.vsix</code> file manually via VS Code Command Palette → <em>Extensions: Install from VSIX...</em></p>
</body>
</html>
EOF

pkgbuild \
  --root "$VSC_WORK/root" \
  --scripts "$VSC_WORK/scripts" \
  --identifier "com.cedzlabs.typehuman.vscode" \
  --version "$VERSION" \
  --install-location "/" \
  "$VSC_WORK/TypeHuman-VSCode-component.pkg" >/dev/null

cat << EOF > "$VSC_WORK/distribution.xml"
<?xml version="1.0" encoding="utf-8"?>
<installer-gui-script minSpecVersion="2">
  <title>TypeHuman (.th) for VS Code v${VERSION}</title>
  <organization>com.cedzlabs</organization>
  <domains enable_anywhere="false" enable_currentUserHome="false" enable_localSystem="true"/>
  <options customize="never" require-scripts="false" hostArchitectures="arm64,x86_64"/>
  <background file="installer-bg.png" mime-type="image/png" alignment="bottomleft" scaling="none"/>
  <background-darkAqua file="installer-bg.png" mime-type="image/png" alignment="bottomleft" scaling="none"/>
  <welcome file="welcome.html" mime-type="text/html"/>
  <readme file="readme.html" mime-type="text/html"/>
  <license file="license.txt" mime-type="text/plain"/>
  <choices-outline>
    <line choice="default">
      <line choice="com.cedzlabs.typehuman.vscode"/>
    </line>
  </choices-outline>
  <choice id="default"/>
  <choice id="com.cedzlabs.typehuman.vscode" visible="false">
    <pkg-ref id="com.cedzlabs.typehuman.vscode"/>
  </choice>
  <pkg-ref id="com.cedzlabs.typehuman.vscode" version="${VERSION}" onConclusion="none">TypeHuman-VSCode-component.pkg</pkg-ref>
</installer-gui-script>
EOF

productbuild \
  --distribution "$VSC_WORK/distribution.xml" \
  --resources "$VSC_WORK/resources" \
  --package-path "$VSC_WORK" \
  "$VSC_WORK/dmg/Install TypeHuman for VS Code.pkg" >/dev/null

cat << EOF > "$VSC_WORK/dmg/README.txt"
TypeHuman (.th) for VS Code & Cursor — macOS Installer

1. Double-click "Install TypeHuman for VS Code.pkg" to run the guided installer
   (Welcome -> Read Me -> Accept License -> Install).
2. If macOS Sequoia shows '"Install TypeHuman for VS Code.pkg" Not Opened':
   - Click "Done"
   - Open System Settings -> Privacy & Security -> Security
   - Click "Open Anyway" next to "Install TypeHuman for VS Code.pkg"
   (Or run in Terminal before opening: xattr -dr com.apple.quarantine ~/Downloads/TypeHuman-VSCode-macos.dmg)
3. Or install manually from VS Code / Cursor:
   code --install-extension vscode-typehuman-${VERSION}.vsix
EOF

create_dmg "TypeHuman-VSCode" "$VSC_WORK/dmg" "$OUT_DIR/TypeHuman-VSCode-macos.dmg"

echo "==> Done! Generated:"
ls -lh "$OUT_DIR"
