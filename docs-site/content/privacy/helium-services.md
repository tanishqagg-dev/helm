---
title: Helm services
synonyms: helium services, helm servers, what does helm connect to, does helm phone home, network requests, background connections, extension proxy, web store proxy, bangs list, !bangs, filter list updates, ublock filter updates, automatic updates, component updates, widevine download, self-host services, own server, custom services url, services.helium.imput.net, turn off all connections, complete setup
origin: helium
status: shipped
path: helm://settings/privacy/services
menu: Settings > Privacy and security > Helm services
default: On. Setup's first screen shows Allow Helm services, on, before anything runs.
helm: Helm keeps Helium's services and still sends them to Helium's server, services.helium.imput.net. Browser updates come from Helm's own feed on GitHub.
pref: helium.services.user_consented | boolean | false | true once you continue past setup's first screen, with either button. Until then Helm contacts none of these services.
pref: helium.services.enabled | boolean | true | Allow connecting to Helm services
pref: helium.services.ext_proxy | boolean | true | Proxy extension downloads and updates
pref: helium.services.bangs | boolean | true | Allow downloading the !bangs list
pref: helium.services.browser_updates | boolean | true | Allow automatic browser updates
pref: helium.services.ublock_assets | boolean | true | Allow downloading filter lists for uBlock Origin
pref: helium.services.origin_override | string | "" | Your own services server. Empty = https://services.helium.imput.net
related: setup, crash-reports, block-ads, install-extensions, site-protected-content
order: 60
source: chrome/browser/resources/settings/privacy_page/services_page.html
source: chrome/browser/resources/settings/privacy_page/services_page.ts
source: chrome/browser/resources/settings/route.ts:25
source: chrome/browser/ui/browser_ui_prefs.cc:283
source: components/helium_services/helium_services_helpers.h:15
source: components/helium_services/helium_services_helpers.cc:80
source: components/search_engines/template_url_bang_manager.cc:198
source: components/spellcheck/spellcheck_build_features.gni:17
source: patches/helm/core/rebrand-helium-to-helm.patch
source: helium-chromium/patches/helium/core/component-updates.patch
source: patches/helm/media/play-protected-content.patch
source: onboarding/src/components/ServicesConsent.svelte
---

Helm services are the web services Helm uses for extension downloads, !bangs, uBlock Origin filter lists and updates. They run on Helium's server at `services.helium.imput.net` unless you set your own, and Helm contacts none of them until you finish setup.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Helm services**.
4. Turn **Allow connecting to Helm services** off to stop all of them, or leave it on and turn off the ones you don't want.

If the page says "Helm services are not available until setup is complete", click **Complete setup**. It opens setup in a new tab. The switches appear once you've been through the services step.

## What each switch does

| Switch | What Helm fetches | If you turn it off |
|---|---|---|
| **Allow connecting to Helm services** | Nothing itself. It's the master switch | None of the switches below work |
| **Proxy extension downloads and updates** | Extensions and their updates, through the services server to protect your privacy | Downloading and updating extensions stops working |
| **Allow downloading the !bangs list** | The list of bangs such as `!w` and `!gh` | Bangs stop working |
| **Allow automatic browser updates** | Helm updates and component updates | Helm stops updating itself |
| **Allow downloading filter lists for uBlock Origin** | Fresh uBlock Origin filter lists, proxied | uBlock uses the lists that came with Helm, which update only when Helm does |

## Use your own server

1. On the **Helm services** page, find **Use your own instance of Helm services**.
2. Type your server's address. It must start with `https://`.
3. Press <kbd>Return</kbd>.

Clear the box to go back to the default server.

## Good to know

- Browser updates come from Helm's update feed on GitHub (`raw.githubusercontent.com/tanishqagg-dev/helm`). Extension downloads, !bangs, filter lists and component updates go to the services server.
- Widevine, the module streaming sites use for protected video, doesn't come from Helm services. **Play protected content** fetches it from Google's update server, and only Widevine goes there. See [[site-protected-content]].
- When Helm changes what its services do, a notice lists the changes at the top of this page. The changes don't apply until you click **Got it**. Tick **Don't notify me again** to skip future notices.
- The page warns never to paste a server address someone else gave you.
- Helium's spell check dictionary switch isn't on the Mac, because macOS does the spell checking.
- Helium's **Crash reporting** row is hidden in Helm. See [[crash-reports]].
