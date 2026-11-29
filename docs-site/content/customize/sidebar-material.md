---
title: Sidebar material
kind: setting
synonyms: liquid glass, glass sidebar, clear glass, glass tint, legibility, sidebar material, translucent sidebar, see through sidebar, desktop shows through, system material, vibrancy, frosted sidebar, solid sidebar, liquid glass
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Material > Sidebar material
default: Gradient
pref: helium.helm.look.material | integer | 0 | 0 = Gradient, 1 = Solid, 2 = System material, 3 = Liquid Glass
pref: helium.helm.look.glass_style | integer | 0 | 0 = Regular, 1 = Clear
pref: helium.helm.look.glass_tint | integer | 0 | 0 = None, 1 = Accent, 2 = Window colour, 3 = Custom
pref: helium.helm.look.glass_tint_color | integer | 0 | The custom glass tint, as a signed 32-bit ARGB number
pref: helium.helm.look.glass_legibility | integer | 0 | 0 = Automatic, 1 = More legible
related: tint, accent-colour, apple-native-style, customize-helm
order: 17
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
---

Chooses what the sidebar is made of: Helm's **Gradient**, a **Solid** colour, macOS's **System material**, or **Liquid Glass**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Material**, next to **Sidebar material**, pick **Gradient**, **Solid**, **System material** or **Liquid Glass**.

| Choice | Look |
|---|---|
| **Gradient** (default) | Helm's soft gradient of your colour |
| **Solid** | One flat colour |
| **System material** | macOS's own material: your desktop shows through, like Finder's sidebar |
| **Liquid Glass** | macOS 26's glass |

## Liquid Glass options

With **Liquid Glass** picked, more rows appear:

- **Glass**: **Regular**, or **Clear** to show more of what's behind.
- **Glass tint**: **None**, **Accent**, **Window colour** or **Custom**, with a **Tint colour** picker for Custom.
- **Legibility** (also shown for System material): **Automatic**, or **More legible** to add contrast behind text.

## Good to know

- Liquid Glass is the real macOS 26 glass: it bends the desktop and windows behind Helm. Tab hover cards, the address list, the command bar and the new tab card turn to glass too.
- **Regular** follows macOS's own Clear or Tinted setting.
- Liquid Glass needs macOS 26. On older macOS, Helm shows System material instead, and the page says so.
- With **Reduce transparency** on in macOS (System Settings > Accessibility > Display), the sidebar is **Solid** whatever you pick, and the page says that too.
- **Tint** sets how strong the gradient is. See [[tint]].
