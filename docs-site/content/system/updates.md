---
title: Update Helm and check your version
kind: task
synonyms: update, updates, check for updates, update Helm, automatic updates, turn off updates, stop updates, about Helm, Helm version, what version, version number, Chromium version, new version, relaunch to update, Nearly up to date, Update Helm menu item, upgrade, Sparkle
origin: helm
status: shipped
path: helm://settings/help
path: helm://settings/privacy/services
menu: Helm > About Helm
default: Checks automatically when Helm starts and every hour
helm: Helm updates from its own feed, not Helium's.
pref: helium.services.browser_updates | boolean | true | false = Helm never checks for updates
pref: helium.services.enabled | boolean | true | false = all Helm services off, updates included
related: helium-services, reset-settings
order: 130
source: chrome/browser/resources/settings/about_page/about_page.html.ts
source: chrome/browser/resources/settings/about_page/about_page.ts:245
source: chrome/browser/mac/sparkle_glue.mm:42
source: chrome/browser/mac/sparkle_glue.mm:334
source: chrome/browser/resources/settings/privacy_page/services_page.html:109
source: components/helium_services/helium_services_helpers.cc:101
source: build/apple/tweak_info_plist.py:226
source: chrome/updater/sparkle.gni
source: chrome/app/chromium_strings.grd:1922
source: patches/helm/core/rebrand-helium-to-helm.patch
source: patches/helm/updater/bundle-version-per-release.patch
source: devutils/shared.sh:128
---

Helm checks for updates on its own, downloads them and installs them in the background. Relaunch Helm to start using the new version. The About Helm page shows your version and checks right away.

## Check for an update now

1. In the menu bar, choose **Helm** > **About Helm**. You can also press <kbd>⌘,</kbd> and click **About Helm** in the sidebar.
2. Wait while the page says **Checking for updates**.
3. If it says **Nearly up to date! Relaunch Helm to finish updating.**, click **Relaunch**.

When there's nothing new, the page says **Helm is up to date**. The version number is under that line.

## Turn automatic updates off

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Helm services**.
4. Turn **Allow automatic browser updates** off.

## Good to know

- Helm checks when it starts and then every hour. An update waits until you relaunch.
- Sometimes macOS needs your permission to replace Helm, for example when it's in a folder your account can't change. The About page then says the version "needs your approval to install". Choose **Update Helm** in the ⋮ menu. macOS may ask for an administrator password.
- Updates need **Allow connecting to Helm services** on. If the Helm services page shows **Complete setup**, finish that first. With updates off, the About page shows only the version.
- **Allow automatic browser updates** also covers Helm's built-in components.
- Copies of Helm you build yourself don't update themselves. Only released builds carry the update key.
