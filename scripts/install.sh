#!/bin/bash
# Installs the latest Masar release in /Applications, after checking the download against its published checksum.
set -euo pipefail

main() {
  local base="https://github.com/jabaliov/masar/releases/latest/download" app="/Applications/Masar.app" major
  [ "$(uname)" = Darwin ] || { echo "Masar is a Mac app."; exit 1; }
  [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ] || { echo "Masar needs a Mac with Apple silicon (M1 or later)."; exit 1; }
  major=$(sw_vers -productVersion | cut -d. -f1)
  [ "$major" -ge 15 ] || { echo "Masar needs macOS 15 or later. This Mac has $(sw_vers -productVersion)."; exit 1; }
  if pgrep -xq Masar; then echo "Masar is open. Save your chart, quit Masar, then run this again."; exit 1; fi

  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  echo "Downloading Masar..."
  curl -fsSL --proto '=https' "$base/Masar.zip" -o "$tmp/Masar.zip"
  curl -fsSL --proto '=https' "$base/Masar.zip.sha256" -o "$tmp/Masar.zip.sha256"
  echo "Checking the download..."
  (cd "$tmp" && shasum -a 256 -c Masar.zip.sha256 >/dev/null) || { echo "The checksum doesn't match. Nothing was installed."; exit 1; }
  ditto -x -k "$tmp/Masar.zip" "$tmp/app"
  codesign --verify --strict "$tmp/app/Masar.app" || { echo "The app is damaged. Nothing was installed."; exit 1; }
  rm -rf "$app"
  ditto "$tmp/app/Masar.app" "$app"
  echo "Installed in Applications. Opening Masar..."
  open "$app"
}
main
