---
title: Always keep these sites active
synonyms: memory saver exceptions, never sleep this site, keep tab awake, exclude site from memory saver, whitelist site, allowlist, stop a tab from sleeping, keep gmail awake, keep music playing tab awake
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > General > Always keep these sites active > Add
default: No sites
pref: performance_tuning.tab_discarding.exceptions_with_time | dictionary | {} | the sites you added, with when you added them
related: memory-saver, tabs-keep-reloading
order: 2
source: chrome/browser/resources/settings/performance_page/performance_page.html.ts:33
source: chrome/browser/resources/settings/performance_page/tab_discard/exception_list.html.ts
source: chrome/browser/resources/settings/performance_page/tab_discard/exception_tabbed_add_dialog.html.ts
source: chrome/browser/resources/settings/performance_page/tab_discard/exception_validation_mixin.ts:16
source: components/performance_manager/user_tuning/prefs.cc:56
source: chrome/browser/performance_manager/policies/discard_eligibility_policy.cc:355
---

Sites on this list never go to sleep, so Memory Saver doesn't free their memory. Use it for a site you need running in the background, such as a chat or music site.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Next to **Always keep these sites active**, click **Add**.
4. On **Add current sites**, tick sites you have open. Or click **Add sites manually** and type an address.
5. Click **Add**.

## Good to know

- To change or remove a site, click **⋮** next to it, then **Edit** or **Remove**.
