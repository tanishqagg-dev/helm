#!/usr/bin/env bash
# Re-create the third-party page captures and favicons the prototype shows.
# They are not committed (other sites' content); this rebuilds them locally
# with headless Helium in a throwaway profile.
set -euo pipefail
cd "$(dirname "$0")"
H="${HELIUM:-/Applications/Helium.app/Contents/MacOS/Helium}"
PROF="$(mktemp -d)"; trap 'rm -rf "$PROF"' EXIT
mkdir -p assets/pages assets/favicons
cap() { perl -e 'alarm shift; exec @ARGV' 45 "$H" --headless=new --user-data-dir="$PROF" --hide-scrollbars --mute-audio \
  --window-size=1280,"${3:-2600}" --force-device-scale-factor=1.5 --virtual-time-budget=9000 --screenshot="assets/pages/$1.png" "$2" >/dev/null 2>&1 || true
  python3 -c "from PIL import Image; Image.open('assets/pages/$1.png').convert('RGB').save('assets/pages/$1.jpg', quality=84, optimize=True)" && rm "assets/pages/$1.png"; echo "captured $1"; }
cap github-helm https://github.com/tanishqagg-dev/helm
cap github-login https://github.com/login 900
cap mdn-pip https://developer.mozilla.org/en-US/docs/Web/API/Picture-in-Picture_API
cap linear https://linear.app/
cap wiki-sailing https://en.wikipedia.org/wiki/Sailing
cap hn https://news.ycombinator.com/
cap apple-mba https://www.apple.com/macbook-air/
cap verge https://www.theverge.com/
for d in github.com linear.app wikipedia.org news.ycombinator.com developer.mozilla.org apple.com theverge.com figma.com claude.ai gmail.com calendar.google.com; do
  curl -sfL -o "assets/favicons/$d.png" "https://www.google.com/s2/favicons?domain_url=https://$d&sz=64" || echo "favicon failed: $d"
done
echo "Coordinates in app.js (Sign in, Star, login fields, the Wikipedia banner) assume these exact pages; re-check them if a site changes."
