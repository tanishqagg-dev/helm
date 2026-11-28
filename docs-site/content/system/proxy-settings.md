---
title: Proxy settings
synonyms: proxy, set a proxy, HTTP proxy, SOCKS proxy, PAC file, auto proxy, network proxy, corporate proxy, proxy server, change proxy
origin: chromium
status: shipped
path: helm://settings/system
menu: Settings > System > Open your computer's proxy settings
default: Uses your Mac's proxy settings
pref: proxy | dictionary | {"mode": "system"} | set by extensions or policy, not by the settings page
related: hardware-acceleration
order: 110
source: chrome/browser/resources/settings/system_page/system_page.html.ts:77
source: components/proxy_config/pref_proxy_config_tracker_impl.cc:587
---

Helm uses the proxy you set in macOS. Its settings row opens the macOS network settings, where you change it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **System** in the sidebar.
3. Click **Open your computer's proxy settings**.
4. Set the proxy in the macOS window that opens.

## Good to know

- If an extension controls the proxy, the row names the extension instead and offers to turn it off.
- If an administrator set the proxy, the row says so and you can't change it here.
