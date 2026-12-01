---
title: Tabs reload when I go back to them
kind: troubleshooting
synonyms: tabs keep reloading, tab refreshes, lost my place, page reloads on switch, tab reloaded, tabs restart, form lost, video restarted, why did my tab reload, background tab refresh
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > Memory > Memory Saver
default: Memory Saver on, Balanced (1 hour)
helm: Helm's Memory Saver waits 1 hour by default, so you'll see this sooner than in Chrome.
pref: performance_tuning.high_efficiency_mode.state | integer | 2 | 0 = off, 2 = on | local
pref: performance_tuning.high_efficiency_mode.aggressiveness | integer | 1 | 0 = Moderate (2 hours), 1 = Balanced (1 hour), 2 = Maximum (30 minutes) | local
related: memory-saver, keep-sites-active, sleeping-tab-icons
order: 3
source: chrome/browser/resources/settings/performance_page/memory_page.html.ts
source: patches/helm/memory/memory-saver-default-1h.patch
source: bench/RESULTS.md
source: patches/helm/memory/reopened-windows-load-few-tabs.patch
source: chrome/browser/performance_manager/policies/discard_eligibility_policy.cc:431
---

A tab you haven't looked at for an hour goes to sleep to save memory. When you click it, it loads again, which looks like a reload. That's Memory Saver.

## Fix it for one site

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Next to **Always keep these sites active**, click **Add** and add the site. See [[keep-sites-active]].

## Make tabs wait longer

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **Memory Saver**, pick **Moderate**. Tabs then wait 2 hours.

## Stop tabs sleeping

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Turn off **Memory Saver**.

## Good to know

- Memory Saver doesn't put a tab to sleep after you've typed into a form on it, so unsent text is safe.
- Sleeping tabs show a grey icon. See [[sleeping-tab-icons]].
- Pinned tabs never sleep. See [[pinned-tabs]].
- When you reopen a closed window, only 2 or 3 of its tabs load right away. The rest load when you click them. See [[reopen-closed-tab]].
- A sleeping tab took about 0.7 seconds to load again in Helm's tests. See [[how-helm-stays-fast]].
