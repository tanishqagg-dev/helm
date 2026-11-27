#!/bin/bash -eu
# Helm: test each Helm size switch on its own with `gn gen`, so one CI run
# reports every bad switch instead of stopping at the first assertion.
# Usage: gn_check_args.sh  (after prepare_sources has run)
_root_dir="$(dirname "$(greadlink -f "$0")")"
source "$_root_dir/devutils/shared.sh"
cd "$_src_dir"
configure_siso >/dev/null

base="$(mktemp)"
# Helium's flags only: strip the Helm block (everything after the marker).
cat "$_main_repo/flags.gn" > "$base"
sed '/^# --- Helm:/,$d' "$_root_dir/flags.macos.gn" | sed 's/^enable_swiftshader=false$/enable_swiftshader=true/' >> "$base"
echo 'target_cpu = "arm64"' >> "$base"
echo 'chrome_pgo_phase=0' >> "$base"

candidates=$(grep -E '^[a-z_]+=' "$_root_dir/flags.macos.gn" | sed -n '/enable_swiftshader=false/,$p'; \
             sed -n '/^# --- Helm:/,$p' "$_root_dir/flags.macos.gn" | grep -E '^[a-z_]+=')
candidates=$(echo "$candidates" | sort -u)

report="$_root_dir/gn_check_report.md"
echo "| switch | gn gen |" > "$report"; echo "|---|---|" >> "$report"
for arg in $candidates; do
  out="out/gncheck_${arg%%=*}"
  mkdir -p "$out"
  { cat "$base"; echo "$arg"; } > "$out/args.gn"
  if log=$("$_gn_path" gen "$out" --fail-on-unused-args 2>&1); then
    echo "| \`$arg\` | ok |" | tee -a "$report"
  else
    first=$(echo "$log" | grep -m1 -E 'ERROR|error' | tr '|' '/')
    echo "| \`$arg\` | FAIL: $first |" | tee -a "$report"
    echo "$log" | head -15
  fi
  rm -rf "$out"
done

# All passing switches together, as the real build will use them.
out=out/gncheck_all; mkdir -p "$out"
{ cat "$base"; grep '| ok |' "$report" | sed -E 's/^\| `([^`]+)`.*/\1/'; } > "$out/args.gn"
if "$_gn_path" gen "$out" --fail-on-unused-args > /tmp/all.log 2>&1; then
  echo "| all passing switches together | ok |" | tee -a "$report"
else
  echo "| all passing switches together | FAIL |" | tee -a "$report"; head -20 /tmp/all.log
fi
cat "$report" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
