---
title: Address ring
kind: setting
synonyms: address bar ring, fluid ring, focus ring, glowing address bar, address bar outline, turn off the ring, plain focus ring, system focus colour, accent ring
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field > Address ring
default: Fluid
pref: helium.helm.look.address_ring | integer | 0 | 0 = Fluid (accent ring with a short sweep as you click in), 1 = Accent (the same ring, no sweep), 2 = System (macOS's focus colour)
related: address-bar-options, accent-colour, customize-helm
order: 8
source: patches/helm/look/council-look-prefs.patch
source: patches/helm/ui/council-address-ring.patch
---

Chooses the ring round the address field while you type: **Fluid**, **Accent** or **System**. At rest there's no ring at all.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address ring**, click **Fluid**, **Accent** or **System**.

## What each one does

| Choice | When you click in |
|---|---|
| **Fluid** (default) | A short sweep of your accent colour settles into a steady ring, in about a sixth of a second. Then nothing moves. |
| **Accent** | A steady ring in your accent colour, with no sweep. |
| **System** | A steady ring in the focus colour set in macOS. |

## Good to know

- Pointing at the address field shows a faint edge in your accent colour.
- With the **Ink** accent, the ring uses the macOS focus colour.
- With **Reduce motion** on in macOS, Fluid skips the sweep.
