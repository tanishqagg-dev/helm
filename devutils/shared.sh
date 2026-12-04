#!/usr/bin/env bash

# Shared build steps for local, development, and CI entry points.
if [ "${BASH_SOURCE[0]:-}" = "$0" ]; then
  set -euo pipefail
fi
if [ -z "${_root_dir:-}" ]; then
  _root_dir="$(dirname "$(dirname "$(greadlink -f "${BASH_SOURCE[0]}")")")"
fi

source "$_root_dir/env.sh"

helium_resources() {
  python3 "$_main_repo/utils/generate_resources.py" "$_main_repo/resources/generate_resources.txt" "$_main_repo/resources"
  python3 "$_main_repo/utils/replace_resources.py" "$_root_dir/resources/platform_resources.txt" "$_root_dir/resources" "$_src_dir"
  python3 "$_main_repo/utils/replace_resources.py" "$_main_repo/resources/helium_resources.txt" "$_main_repo/resources" "$_src_dir"
  helm_resources
}

# Helm: swap Helium's onboarding (unpacked from deps.ini) for Helm's, which
# lives in onboarding/. Gated on onboarding/HELM_READY so a half-finished
# redesign never ships; until then Helium's page ships with Helm strings.
helm_onboarding() {
  local src="$_root_dir/onboarding" dest="$_src_dir/components/helium_onboarding"
  [ -f "$src/HELM_READY" ] || { echo "helm: onboarding not marked ready, keeping Helium's"; return 0; }
  rsync -a --delete --exclude node_modules --exclude dist "$src/" "$dest/" || return
  (cd "$dest" && npx --yes pnpm@10 install --frozen-lockfile --shamefully-hoist \
     --node-linker hoisted) || return
}

# Helm: copy the Helm Core extension (extension/helm-core) into
# components/helm_core and generate its BUILD.gn (every file becomes a pak
# resource) and extension_ids.h. patches/helm/core/helm-core-component.patch
# registers it as a hidden component extension, like Helium's extstore_fixups.
# Helm: Helm's MCP server (mcp/, bundled by esbuild into one file) goes into
# components/helm_mcp, which chrome/BUILD.gn puts in Helm.app's Resources/
# helm-mcp. Setup's Your AI registers it with the AI apps the user picks.
helm_mcp_server() {
  local src="$_root_dir/mcp" dest="$_src_dir/components/helm_mcp"
  if [ ! -f "$src/dist/helm-mcp.mjs" ]; then
    (cd "$src" && npm ci --no-audit --no-fund && node build.mjs) || return
  fi
  mkdir -p "$dest" && cp "$src/dist/helm-mcp.mjs" "$dest/helm-mcp.mjs"
}

# Helm: native WebUI pages (webui/<page>) become components/helm_<page>, each
# with a generated BUILD.gn that packs every file into helm_<page>_resources.pak.
helm_webui_sources() {
  local page name dest
  for page in "$_root_dir"/webui/*/; do
    page="${page%/}"
    name="helm_$(basename "$page" | tr '-' '_')"
    dest="$_src_dir/components/$name"
    rm -rf "$dest" && mkdir -p "$dest" || return
    rsync -a --exclude README.md --exclude .DS_Store "$page/" "$dest/" || return
    python3 "$_root_dir/utils/helm_webui_gn.py" "$dest" "$name" || return
  done
}

# Helm: the three AdGuard annoyance lists Helm turns on in uBlock
# (patches/helm/ublock) ship inside uBlock, like its default lists, so a new
# profile's uBlock is ready in about a second instead of waiting ~10 s to
# download them (and holding pages back meanwhile). The bundled copy is their
# only source in the bundled assets.json: fresh copies come only through Helm
# services' proxy (its own assets.json), never straight from filters.adtidy.org.
# A failed download here leaves a list empty until services update it.
helm_ublock_lists() {
  local dest="$_src_dir/third_party/ublock/assets/thirdparties/filters.adtidy.org" n
  mkdir -p "$dest" || return
  for n in 19 20 21; do
    curl -fsSL --retry 3 --max-time 120 -o "$dest/$n.txt.part" \
      "https://filters.adtidy.org/extension/ublock/filters/$n.txt" &&
      mv "$dest/$n.txt.part" "$dest/$n.txt" ||
      { rm -f "$dest/$n.txt.part"; echo "helm: couldn't bundle AdGuard list $n; it stays empty until Helm services update it"; }
  done
  return 0
}

helm_core_sources() {
  local src="$_root_dir/extension/helm-core" dest="$_src_dir/components/helm_core"
  rm -rf "$dest" && mkdir -p "$dest" || return
  rsync -a --exclude README.md --exclude .DS_Store "$src/" "$dest/" || return
  # The Helm MCP Bridge (mcp/bridge) rides in the same pak but loads as its own
  # component extension with its own, narrower permissions.
  if [ -f "$_root_dir/mcp/bridge/manifest.json" ]; then
    rsync -a --exclude README.md --exclude .DS_Store "$_root_dir/mcp/bridge/" "$dest/mcp_bridge/" || return
  fi
  python3 "$_root_dir/utils/helm_core_gn.py" "$dest" || return
}

# Helm: brand assets from resources/helm/ (made by utils/make_branding.py)
# replace Helium's in the same slots. Runs after helium_resources, so Helm wins.
helm_resources() {
  python3 "$_main_repo/utils/generate_resources.py" "$_root_dir/resources/helm_generate.txt" "$_root_dir/resources"
  python3 "$_main_repo/utils/replace_resources.py" "$_root_dir/resources/helm_resources.txt" "$_root_dir/resources" "$_src_dir"
}

fetch_sources() {
  local download="${1:-true}" host_arch
  local downloads=("$_root_dir/downloads.ini" "$_main_repo/deps.ini")

  mkdir -p "$_download_cache" || return
  if [ "$download" = false ]; then
    python3 "$_main_repo/utils/clone.py" -o "$_src_dir" || return
  else
    # Select host tools; each overlay supports both target architectures.
    case "$(uname -m)" in
      arm64) host_arch=arm64 ;;
      x86_64) host_arch=x64 ;;
      *) echo "Unsupported macOS host architecture: $(uname -m)" >&2; return 1 ;;
    esac
    downloads=("$_main_repo/downloads.ini" "$_root_dir/downloads.$host_arch.ini" "${downloads[@]}")
  fi

  python3 "$_main_repo/utils/downloads.py" retrieve -i "${downloads[@]}" -c "$_download_cache" || return
  python3 "$_main_repo/utils/downloads.py" unpack -i "${downloads[@]}" -c "$_download_cache" "$_src_dir" || return

  # The macOS remote wrapper uses a separate Linux compiler on workers.
  if [ -n "${SISO_REAPI_ADDRESS:-}" ]; then
    python3 "$_src_dir/tools/clang/scripts/update.py" \
      --host-os=linux \
      --output-dir="$_src_dir/third_party/llvm-build/Release+Asserts_linux"
  fi
}

prepare_sources() {
  rm -rf "$_src_dir/out"
  fetch_sources "${1:-true}" || return

  # Prune Helium's pristine tree first. helm_onboarding swaps in our own
  # onboarding and reinstalls its node_modules, so prebuilt files that
  # pruning.list names (esbuild wasm for other platforms) no longer exist.
  mkdir -p "$_out_dir"
  python3 "$_main_repo/utils/prune_binaries.py" --keep-build-dependencies "$_src_dir" "$_main_repo/pruning.list" || return

  helm_onboarding || return
  helm_core_sources || return
  helm_mcp_server || return
  helm_webui_sources || return

  python3 "$_main_repo/utils/patches.py" apply "$_src_dir" "$_main_repo/patches" "$_root_dir/patches"
  helm_ublock_lists
  python3 "$_main_repo/utils/domain_substitution.py" apply -r "$_main_repo/domain_regex.list" -f "$_main_repo/domain_substitution.list" "$_src_dir"
  python3 "$_main_repo/utils/name_substitution.py" --sub -t "$_src_dir"
  # Helm: second pass, Helium -> Helm in user-visible strings (keeps .xtb IDs in sync)
  python3 "$_root_dir/utils/helm_name_substitution.py" --sub -t "$_src_dir"
  python3 "$_main_repo/utils/i18n_apply.py" -t "$_src_dir"
  python3 "$_main_repo/utils/helium_version.py" \
    --tree "$_main_repo" --platform-tree "$_root_dir" --chromium-tree "$_src_dir"

  helium_resources
}

write_gn_args() {
  local arch="$1" mode="$2" args="$_out_dir/args.gn"
  local target_cpu=arm64
  if [ "$arch" = x86_64 ]; then
    target_cpu=x64
  fi

  mkdir -p "$_out_dir"
  cat "$_main_repo/flags.gn" "$_root_dir/flags.macos.gn" > "$args"
  printf 'target_cpu = "%s"\n' "$target_cpu" >> "$args"

  if [ "$mode" = ci ]; then
    if [ -n "${PROD_MACOS_SPECIAL_ENTITLEMENTS_PROFILE_B64:-}" ]; then
      echo 'include_branded_entitlements=true' >> "$args"
    fi
    if [ -n "${PROD_MACOS_SPARKLE_ED_PUB_KEY:-}" ]; then
      echo 'enable_sparkle=true' >> "$args"
      printf 'sparkle_ed_key="%s"\n' "$PROD_MACOS_SPARKLE_ED_PUB_KEY" >> "$args"
    fi
    echo 'symbol_level=1' >> "$args"
  else
    if [ "$mode" = dev ] && [ -n "${SISO_REAPI_ADDRESS:-}" ]; then
      echo 'use_remoteexec = true' >> "$args"
    elif command -v sccache >/dev/null 2>&1; then
      echo 'cc_wrapper="sccache"' >> "$args"
    elif command -v ccache >/dev/null 2>&1; then
      echo 'cc_wrapper="env CCACHE_COMPILERCHECK=content CCACHE_SLOPPINESS=time_macros ccache"' >> "$args"
    else
      echo 'warn: sccache or ccache is not available' >&2
    fi

    if [ "$mode" = release ] && [ -n "${MACOS_CERTIFICATE_NAME:-}" ] && [ -n "${PROD_MACOS_SPECIAL_ENTITLEMENTS_PROFILE_PATH:-}" ]; then
      echo 'include_branded_entitlements=true' >> "$args"
    fi
    if [ "$mode" = dev ]; then
      # Helm: no debug symbols in dev builds; saves ~15 GB on a laptop disk
      sed -e s/is_official_build/is_component_build/ -e 's/^symbol_level=1$/symbol_level=0/' "$args" > "$args.tmp"
      mv "$args.tmp" "$args"
      # Helm: Chromium 158's precompiled headers break with its clang 24
      # ("missing 'export module' declaration"); official builds skip PCH too.
      echo 'enable_precompiled_headers=false' >> "$args"
    fi
  fi

  if [ "$mode" != dev ]; then
    echo 'chrome_pgo_phase=2' >> "$args"
  fi
}

configure_siso() {
  local backend=""
  if [ -n "${SISO_REAPI_ADDRESS:-}" ]; then
    export SISO_REAPI_INSTANCE="${SISO_REAPI_INSTANCE:-main}"
    backend=nativelink.star
  fi

  python3 "$_src_dir/build/config/siso/configure_siso.py" \
    --rbe_instance=projects/rbe-chrome-untrusted/instances/default_instance \
    --reapi_address="${SISO_REAPI_ADDRESS:-}" \
    --reapi_instance="${SISO_REAPI_INSTANCE:-}" \
    --reapi_backend_config_path="$backend"
}

gn_gen() {
  cd "$_src_dir"
  configure_siso
  "$_gn_path" gen "$_out_dir" --fail-on-unused-args "$@"
}

configure_build() {
  write_gn_args "$1" "$2"
  gn_gen
}

helium_build() {
  cd "$_src_dir"
  local SISO_PATH="${SISO_PATH:-$_siso_path}"
  export SISO_PATH
  local -a command=(python3 "$_depot_tools_dir/autoninja.py" -C "$_out_dir" chrome chromedriver)
  if [ "${_helium_exec_build:-}" = true ]; then
    exec "${command[@]}" "$@"
  fi
  "${command[@]}" "$@"
}

if [ "${BASH_SOURCE[0]:-}" = "$0" ]; then
  if [ "${1:-}" != build ]; then
    echo "Usage: $0 build [options and targets]" >&2
    exit 2
  fi
  shift
  _helium_exec_build=true
  helium_build "$@"
fi
