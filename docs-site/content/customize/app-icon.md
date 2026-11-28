---
title: App icon
kind: setting
synonyms: change app icon, dock icon, change the icon, helm logo, alternate icon, app switcher icon, midnight icon, paper icon, ember icon, ocean icon, mono icon, black and white icon
origin: helm
status: shipped
path: helm://settings/appearance
path: helm://newtab
menu: Settings > Appearance and behavior > Make Helm yours > App icon
default: Glow
pref: helium.helm.look.app_icon | string | "glow" | "glow", "midnight", "paper", "ember", "ocean" or "mono"
related: new-tab-page, rounder-corners, customize-helm
order: 1
source: patches/helm/look/app-icon-picker.patch
source: patches/helm/look/make-helm-yours.patch
source: webui/pages/newtab.html
source: chrome/browser/ui/browser_ui_prefs.cc
---

Pick one of six Helm icons for the Dock and the app switcher. The change shows at once, while Helm is running.

[[figure:app-icons]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**.
3. Under **Make Helm yours**, next to **App icon**, click **Glow**, **Midnight**, **Paper**, **Ember**, **Ocean** or **Mono**.

The new tab page has the same choice: press <kbd>⌘T</kbd>, click **Customise**, and pick under **App icon**. Or press <kbd>⌘E</kbd> and type `app icon`.

## Good to know

- macOS shows your pick only while Helm is open. When Helm quits, the Dock goes back to the Glow icon stored in the app, until the next launch.
- Finder, Launchpad and the Applications folder always show the Glow icon.
- The icon follows the profile you used last, if you have more than one.
