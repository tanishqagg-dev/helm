#!/usr/bin/env bash
# Start the next Helm release: bump revision.txt (the last part of 0.22.5.N and
# of the bundle version Sparkle compares), commit, push, and start the release
# build. Installed copies of Helm pick it up from the update feed automatically.
set -euo pipefail
cd "$(dirname "$0")/.."
n=$(( $(cat revision.txt) + 1 ))
echo "$n" > revision.txt
git add revision.txt
git commit -q -m "Release: Helm revision $n"
git push -q origin main
gh workflow run build.yml -f do-release=true -f runner=macos-latest
echo "Building Helm release revision $n; follow it with: gh run list --workflow build.yml --limit 1"
