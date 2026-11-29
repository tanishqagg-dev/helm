---
title: Sidebar material
kind: setting
synonyms: sidebar material, translucent sidebar, see through sidebar, desktop shows through, system material, vibrancy, frosted sidebar, solid sidebar, liquid glass
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Sidebar material
default: Gradient
pref: helium.helm.look.material | integer | 0 | 0 = Gradient, 1 = Solid, 2 = System material
related: tint, accent-colour, apple-native-style, customize-helm
order: 17
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Chooses what the sidebar is made of: Helm's **Gradient**, a **Solid** colour, or macOS's **System material**.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Sidebar material**, pick **Gradient**, **Solid** or **System material**.

| Choice | Look |
|---|---|
| **Gradient** (default) | Helm's soft gradient of your colour |
| **Solid** | One flat colour |
| **System material** | macOS's own material: your desktop shows through, like Finder's sidebar |

## Good to know

- With **Reduce transparency** on in macOS (System Settings > Accessibility > Display), the sidebar is **Solid** whatever you pick.
- **Tint** sets how strong the gradient is. See [[tint]].
