---
title: Install extensions
kind: task
synonyms: add extension, chrome web store, add to helm, add to chrome, install add-on, plugins, add-ons, chrome extensions in helm, get extensions
origin: helm
status: shipped
path: helm://extensions
menu: Chrome Web Store > Add to Helm
default: Chrome Web Store extensions install as in Chrome
helm: The Chrome Web Store's button reads "Add to Helm" instead of "Add to Chrome".
related: manage-extensions, extension-shortcuts, block-ads, helium-services
order: 1
source: patches/helm/core/webstore-says-helm.patch
source: components/extstore_fixups/chrome-webstore.js
---

Helm runs Chrome extensions. Install them from the Chrome Web Store, where the button says **Add to Helm**.

## Steps

1. Go to `chromewebstore.google.com` and open the extension's page.
2. Click **Add to Helm**.
3. Read the permissions it asks for, then click **Add extension**.
4. Find it in the extensions menu (the puzzle piece in the toolbar). Pin it there to keep its button in view.

## Good to know

- Extensions download through Helium's servers. If **Proxy extension downloads and updates** is off, installing fails. See [[helium-services]].
- Helm already has an ad blocker, uBlock Origin, so you don't need another one. See [[block-ads]].
- Remove a button you've pinned the same way: open the extensions menu and click the pin again.
