---
title: CPU performance tier override
synonyms: cpu tier, cpu performance api, override cpu performance, report slower cpu, test low end device, web developer cpu tier, performance tier reported to websites
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > Speed > Override CPU performance tier
default: Don't override
pref: cpu_performance_tier_override | integer | -1 | -1 = Don't override, 0 = Unknown, 1 = Low, 2 = Mid, 3 = High, 4 = Ultra
related: preload-pages
order: 8
source: chrome/browser/resources/settings/performance_page/speed_page.html.ts:106
source: chrome/browser/resources/settings/performance_page/speed_page.ts:72
source: chrome/common/pref_names.h:3423
source: third_party/blink/renderer/platform/runtime_enabled_features.json5:1546
source: chrome/browser/chrome_content_browser_client.cc:1753
---

Websites can ask how fast your Mac's processor is, as a tier from 1 to 4. This setting makes Helm report a tier you choose instead of the real one. It's mostly for web developers testing their sites.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **Speed**, find **Override CPU performance tier**. It shows your processor and the tier Helm would normally report.
4. Choose a tier from **Tier 1: LOW** to **Tier 4: ULTRA**, or **Don't override**.

## Good to know

- This doesn't make your Mac faster or slower. It only changes what websites are told.
