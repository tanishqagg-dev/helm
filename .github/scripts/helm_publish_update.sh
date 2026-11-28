#!/bin/bash -eu
# Publish a Helm release to the Sparkle update feed.
#
#   helm_publish_update.sh <path/to/helm_X_arm64-macos.dmg> <release tag>
#
# Needs:  HELM_SPARKLE_ED_PRIVATE_KEY_PEM  Ed25519 private key (PEM) from secrets
#         GH_TOKEN                          token that can push to this repo
#
# What it does:
#   1. reads CFBundleVersion / CFBundleShortVersionString from the DMG's app;
#   2. signs the DMG with the Ed25519 key (Sparkle's sparkle:edSignature);
#   3. prepends an <item> to updates/mac/appcast-arm64.xml on the `updates`
#      branch, keeping the newest 10 items, and pushes it.
# Helm.app checks https://raw.githubusercontent.com/<repo>/updates/mac/appcast-arm64.xml
# (see patches/helm/core/rebrand-helium-to-helm.patch).

dmg="$1"
tag="$2"
repo="${GITHUB_REPOSITORY:-tanishqagg-dev/helm}"
arch=arm64
openssl=/opt/homebrew/opt/openssl@3/bin/openssl
[ -x "$openssl" ] || openssl=openssl

work="$(mktemp -d)"
trap 'hdiutil detach -quiet "$work/mnt" 2>/dev/null || true; rm -rf "$work"' EXIT

# 1. versions from the app inside the DMG
hdiutil attach -quiet -nobrowse -readonly -mountpoint "$work/mnt" "$dmg"
plist="$(echo "$work"/mnt/*.app/Contents/Info.plist)"
version="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "$plist")"
short="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$plist")"
minos="$(/usr/libexec/PlistBuddy -c 'Print :LSMinimumSystemVersion' "$plist" 2>/dev/null || echo 12.0)"
hdiutil detach -quiet "$work/mnt"
echo "Helm $short (bundle version $version), minimum macOS $minos"

# 2. Ed25519 signature over the exact DMG bytes
umask 077
printf '%s\n' "$HELM_SPARKLE_ED_PRIVATE_KEY_PEM" > "$work/key.pem"
"$openssl" pkeyutl -sign -inkey "$work/key.pem" -rawin -in "$dmg" -out "$work/sig"
rm -f "$work/key.pem"
signature="$(base64 < "$work/sig" | tr -d '\n')"
length="$(stat -f %z "$dmg")"
url="https://github.com/$repo/releases/download/$tag/$(basename "$dmg")"

# 3. update the feed on the `updates` branch
remote="${HELM_FEED_REMOTE:-https://x-access-token:${GH_TOKEN:-}@github.com/$repo.git}"   # override for tests
git clone --quiet --depth 1 --branch updates "$remote" "$work/feed" 2>/dev/null || {
  git init --quiet "$work/feed"
  git -C "$work/feed" checkout --quiet --orphan updates
  git -C "$work/feed" remote add origin "$remote"
}
mkdir -p "$work/feed/mac"
python3 - "$work/feed/mac/appcast-$arch.xml" <<PY
import sys, datetime, xml.etree.ElementTree as ET
path = sys.argv[1]
SP = 'http://www.andymatuschak.org/xml-namespaces/sparkle'
ET.register_namespace('sparkle', SP)
try:
    tree = ET.parse(path); channel = tree.getroot().find('channel')
except (FileNotFoundError, ET.ParseError):
    rss = ET.Element('rss', {'version': '2.0'})
    channel = ET.SubElement(rss, 'channel')
    ET.SubElement(channel, 'title').text = 'Helm'
    ET.SubElement(channel, 'link').text = 'https://github.com/$repo'
    tree = ET.ElementTree(rss)
for old in channel.findall('item'):
    if old.findtext('{%s}version' % SP) == '$version':
        channel.remove(old)                     # re-publishing the same build
item = ET.Element('item')
ET.SubElement(item, 'title').text = 'Helm $short'
ET.SubElement(item, 'pubDate').text = datetime.datetime.now(datetime.timezone.utc).strftime('%a, %d %b %Y %H:%M:%S +0000')
ET.SubElement(item, '{%s}version' % SP).text = '$version'
ET.SubElement(item, '{%s}shortVersionString' % SP).text = '$short'
ET.SubElement(item, '{%s}minimumSystemVersion' % SP).text = '$minos'
ET.SubElement(item, '{%s}releaseNotesLink' % SP).text = 'https://github.com/$repo/releases/tag/$tag'
ET.SubElement(item, 'enclosure', {'url': '$url', 'length': '$length', 'type': 'application/octet-stream',
                                  '{%s}edSignature' % SP: '$signature'})
items = channel.findall('item')
for old in items: channel.remove(old)
for it in [item] + items[:9]: channel.append(it)
ET.indent(tree)
tree.write(path, encoding='utf-8', xml_declaration=True)
PY
cd "$work/feed"
git add mac
git -c user.name="Helm release" -c user.email="releases@helm.invalid" commit --quiet -m "Helm $short ($version)"
git push --quiet origin updates
echo "Published Helm $short to https://raw.githubusercontent.com/$repo/updates/mac/appcast-$arch.xml"
