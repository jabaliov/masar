#!/bin/bash
# Builds build.noindex/Masar.app, signed for this Mac only.
# Spotlight skips folders ending in .noindex, so this copy never shows up beside the installed one.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
app=../build.noindex/Masar.app
v=$(sed -n 's/^pub const VERSION: str = "\(.*\)"$/\1/p' about.blood)
grep -q "version: \"$v\"" package.blood && [ "$(plutil -extract CFBundleShortVersionString raw mac/Info.plist)" = "$v" ] || { echo "about.blood, package.blood and Info.plist name different versions" >&2; exit 1; }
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
