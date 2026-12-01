# Helm

The browser your agents can steer. Helm by Overboard.

Helm is a fork of [Helium](https://github.com/imputnet/helium), which itself
builds on ungoogled-chromium. This repo started as a copy of
[helium-macos](https://github.com/imputnet/helium-macos) with its full git
history (remote `upstream`), so Helium releases can be merged in. Helium's
core patch set comes in as the `helium-chromium` submodule, pinned and
unmodified. Everything Helm adds sits on top.

## What Helm changes

| Area | Change | Where |
|---|---|---|
| Name | Helium → Helm in the UI and translations, `helm://` pages, bundle id `company.overboard.helm`, its own profile folder, Helium's crash server and update feed unhooked | `patches/helm/core/rebrand-helium-to-helm.patch`, `utils/helm_name_substitution.py` |
| Brand | The h-sail icon in every slot Helium brands (Dock, tab strip, omnibox, settings), plus the macOS 26 Icon Composer icon | `resources/helm/`, `utils/make_branding.py`, `utils/helm_glyph.py`, `utils/compile_mac_icon.sh` |
| Picture-in-picture | Sites can't block PiP any more (Netflix, Prime); a playing video pops out on its own when you switch tabs | `patches/helm/media/` |
| Downloads | Parallel downloading on, with 6 connections instead of Chromium's 3 (which it leaves off on Mac) | `patches/helm/downloads/` |
| Distractions | uBlock Origin also turns on AdGuard's popup-overlay, app-banner and other-annoyance lists by default | `patches/helm/ublock/` |
| Download size | No SwiftShader Vulkan, Screen AI or Drive PDF saving; English UI only | `flags.macos.gn`, `helm_locales.txt`, `utils/prune_locales.sh` |
| Look and motion | Ink chrome; Helm's springs (`design/prototype/MOTION.md`) in native code; a selection and a hover pill that slide between sidebar rows; the fluid gradient ring on the address pill; pinned tabs as favourite tiles; rounder menus and a floating find bar; a corner style setting (round, standard, sharp) | `patches/helm/ui/`, `patches/helm/look/` |
| Helm Core | Built-in extension: full-page screenshots, hide distractions, Cmd+K command bar, Hitch link | `extension/helm-core/` |
| RAM | Measured runtime settings (in progress) | `bench/` |

### Size, measured

Measured by repacking the installed Helium 0.22.4.1 (arm64) into a ULMO DMG
with `hdiutil` (Helium's official DMG, made with `pkg-dmg`, is 118.9 MB, so
compare the differences, not the absolute numbers):

| Build | DMG |
|---|---|
| Helium, repacked as-is | 130.1 MB |
| without SwiftShader | 125.2 MB |
| also English-only UI | 115.1 MB |

The build-flag removals shrink the main framework binary too, but that can
only be measured after the first CI build.

## Building

A Chromium build needs about 100 GB of disk and many hours, so Helm builds on
GitHub Actions. That's Helium's own phased workflow: each job runs up to
6 hours and the next one resumes. Run **Actions → Build macOS binaries of
Helm** with `do-release` ticked to publish a DMG. It builds arm64 only and is
ad-hoc signed until there's an Apple Developer ID, so open it the first time
with right-click → Open.

On a Mac with enough disk, `./build.sh` still works (see `docs/building.md`).

## Writing Helm patches without a Chromium checkout

`utils/minitree.py` downloads only the Chromium files a patch touches (at the
version in `helium-chromium/chromium_version.txt`), then applies every Helium
and platform patch to them in series order:

```bash
# Get files exactly as Helium leaves them, edit, then diff into patches/helm/
python3 utils/minitree.py /tmp/tree path/to/file.cc
# Check that all Helm patches apply on top of Helium
python3 utils/minitree.py --check-helm /tmp/check
# Rewrite Helm patches so they apply at exact line numbers (CI rejects offsets)
python3 utils/minitree.py --refresh-helm /tmp/refresh
```

## Brand assets

```bash
python3 utils/make_branding.py      # glyph + glow → every branding slot
./utils/compile_mac_icon.sh         # Icon Composer → Assets.car + app.icns (Xcode 26)
```

The glyph is built from geometry in `utils/helm_glyph.py`: one stroke weight,
concentric arches, and a constant gap between mast and sail. Its proportions
come from the approved render in `../brand/brandkit/helm-icon.png`. The glow is
a 36-blob least-squares fit of that render, saved as
`resources/helm/glow.json` so the onboarding animation can use the same
colours.

## Before a public release

- Helium services (`services.helium.imput.net`) are still the default for the
  opt-in extension proxy and filter-list updates. Run Helm's own or turn the
  default off. Helium's infrastructure isn't ours to lean on at scale.
- The onboarding page is still Helium's (`components/helium_onboarding`).
- Sign with a Developer ID and notarise. This is also a speed item. The speed
  chat measured macOS's checks on an ad-hoc signature at about 80 ms more
  before Chromium even starts (Helium signed: 26 ms; the same Helium
  ad-hoc: 109 ms; Helm today: 82 ms). Signed the same way, Helm and
  Helium start equally fast, so the signature is the whole startup-paint
  gap. The workflow is ready (it's Helium's). It needs an Apple
  Developer Program membership and these repository secrets:
  - `PROD_MACOS_CERTIFICATE`: the Developer ID Application certificate as
    a base64 .p12;
  - `PROD_MACOS_CERTIFICATE_PWD` and `PROD_MACOS_CERTIFICATE_NAME`
    ("Developer ID Application: Name (TEAMID)");
  - `PROD_MACOS_CI_KEYCHAIN_PWD`: any password for the CI keychain;
  - `PROD_MACOS_NOTARIZATION_APPLE_ID`, `PROD_MACOS_NOTARIZATION_TEAM_ID`
    and `PROD_MACOS_NOTARIZATION_PWD` (an app-specific password);
  - optionally `PROD_MACOS_SPECIAL_ENTITLEMENTS_PROFILE_B64`.
  Only the Sparkle keys are set so far.
- Point Sparkle at an update feed. The signing keys are set:
  `HELM_SPARKLE_ED_PRIVATE_KEY_PEM` and `PROD_MACOS_SPARKLE_ED_PUB_KEY`.
- Language packs as downloads instead of English-only.

## Credits and license

Helm is built on [Helium](https://github.com/imputnet/helium) by imput and on
[ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium).

All code, patches and other content unique to Helm or Helium is licensed under
GPL-3.0; see [LICENSE](LICENSE). Content imported from other projects keeps
its original license (for example ungoogled-chromium's
[BSD 3-Clause license](LICENSE.ungoogled_chromium)).
