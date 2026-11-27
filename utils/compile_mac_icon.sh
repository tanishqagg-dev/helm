#!/usr/bin/env bash
# Compile resources/helm/AppIcon.icon (Icon Composer) into the Assets.car and
# app.icns that resources/platform_resources.txt copies into Chromium.
# Needs Xcode 26+ (actool with .icon support). Run after utils/make_branding.py.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R "$root/resources/helm/AppIcon.icon" "$tmp/"
mkdir "$tmp/out"
xcrun actool --compile "$tmp/out" --platform macosx --minimum-deployment-target 12.0 \
  --app-icon AppIcon --output-partial-info-plist "$tmp/partial.plist" \
  "$tmp/AppIcon.icon" >/dev/null
cp "$tmp/out/Assets.car" "$root/resources/assets/Assets.car"
cp "$tmp/out/AppIcon.icns" "$root/resources/assets/app.icns"
rm -rf "$root/resources/assets/AppIcon.icon"
cp -R "$root/resources/helm/AppIcon.icon" "$root/resources/assets/AppIcon.icon"
cp "$root/resources/helm/legacy.png" "$root/resources/assets/legacy.png"
cp "$root/resources/helm/legacy_crop.png" "$root/resources/assets/legacy_crop.png"
ls -la "$root/resources/assets/Assets.car" "$root/resources/assets/app.icns"
