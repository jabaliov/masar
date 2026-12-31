#!/bin/bash
# Builds dist/Masar.app, signed for this Mac only.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
app=../dist/Masar.app
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
blood build -o "$app/Contents/MacOS/Masar"
cp mac/Info.plist "$app/Contents/Info.plist"
if [ ! -f mac/Masar.icns ]; then
  tmp=$(mktemp -d); swift mac/icon.swift "$tmp/Masar.iconset"; iconutil -c icns "$tmp/Masar.iconset" -o mac/Masar.icns; rm -r "$tmp"
fi
cp mac/Masar.icns "$app/Contents/Resources/Masar.icns"
cp ../LICENSE ../THIRD-PARTY-NOTICES.md "$app/Contents/Resources/"
codesign --force --sign - "$app"
codesign --verify --strict "$app" && echo "$app"
