#!/usr/bin/env bash
# Remove Chromium UI locales Helm doesn't ship. Usage: prune_locales.sh App.app keep-list.txt
# The keep list holds macOS .lproj base names (en, en_GB, es_419 ...). Gendered
# variants (de_FEMININE ...) follow their base language automatically.
set -euo pipefail
app="$1"; list="$2"
[ "${HELM_ALL_LOCALES:-0}" = 1 ] && { echo "prune_locales: keeping all locales"; exit 0; }
res=$(echo "$app"/Contents/Frameworks/*.framework/Versions/Current/Resources)
keep=$(grep -v '^\s*#' "$list" | tr -s ' \n' ' ')
removed=0
for d in "$res"/*.lproj; do
  base=$(basename "$d" .lproj); lang=${base%_FEMININE}; lang=${lang%_MASCULINE}; lang=${lang%_NEUTER}
  case " $keep " in *" $lang "*) ;; *) rm -rf "$d"; removed=$((removed+1));; esac
done
echo "prune_locales: removed $removed .lproj folders, kept: $keep"
