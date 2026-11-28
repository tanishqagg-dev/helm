#!/usr/bin/env bash
# Helm Preview: the installed Helium, configured the way Helm ships, in its own
# profile (your normal Helium profile is never touched). Until the compiled
# Helm.app exists, this is the closest thing to it:
#   - vertical sidebar layout (Helium's native vertical tab strip)
#   - dark, neutral (ink) colours
#   - Helm Core loaded: glow new tab page, Cmd+E command bar, Cmd+J agent panel
# Usage: utils/helm-preview.sh [--reset]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
profile="$HOME/Library/Application Support/Helm Preview"
helium="/Applications/Helium.app/Contents/MacOS/Helium"
[ "${1:-}" = --reset ] && rm -rf "$profile"
if [ ! -d "$profile/Default" ]; then
  mkdir -p "$profile/Default"
  cat > "$profile/Default/Preferences" <<'JSON'
{
  "helium": { "browser": { "layout": 2, "vertical_right_aligned": false } },
  "vertical_tabs": { "expand_on_hover": false },
  "browser": { "theme": { "color_scheme2": 2, "is_grayscale2": true } },
  "extensions": { "pinned_extensions": ["ienkocggofondbjhechjajhknlmkibgg"] },
  "bookmark_bar": { "show_on_all_tabs": false }
}
JSON
  cat > "$profile/Local State" <<'JSON'
{ "helium": { "completed_onboarding": true } }
JSON
fi
exec "$helium" --user-data-dir="$profile" --load-extension="$here/extension/helm-core" \
  --no-first-run --no-default-browser-check "$@"
