---
title: Memory Saver
synonyms: save memory, sleep this tab, sleep tab now, unload tab, put a tab to sleep, discard tab now, hibernate tab, sleeping tabs, tab sleep, sleep tabs, hibernate tabs, discard tabs, inactive tabs, free up ram, helm uses too much memory, high memory, ram usage, tab snooze, edge sleeping tabs, turn off memory saver, stop tabs sleeping
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > Memory > Memory Saver
default: On, Balanced (recommended). Tabs sleep after 1 hour in the background.
helm: Helm puts tabs to sleep sooner than Chrome. Balanced waits 1 hour (Chrome 4), Moderate 2 hours (Chrome 6) and Maximum 30 minutes (Chrome 2). Helium turns Memory Saver on; Chrome leaves it off.
pref: performance_tuning.high_efficiency_mode.state | integer | 2 | 0 = off, 2 = on | local
pref: performance_tuning.high_efficiency_mode.aggressiveness | integer | 1 | 0 = Moderate (2 hours), 1 = Balanced (1 hour), 2 = Maximum (30 minutes) | local
related: keep-sites-active, tabs-keep-reloading, sleeping-tab-icons, tab-hover-previews, energy-saver, how-helm-stays-fast
order: 1
source: chrome/browser/resources/settings/performance_page/memory_page.html.ts
source: components/performance_manager/user_tuning/prefs.cc:34
source: components/performance_manager/public/user_tuning/prefs.h:27
source: chrome/browser/performance_manager/policies/memory_saver_mode_policy.cc:220
source: chrome/browser/performance_manager/policies/discard_eligibility_policy.cc:286
source: patches/helm/memory/memory-saver-default-1h.patch
source: helium-chromium/patches/helium/core/memory-saving-by-default.patch
source: bench/RESULTS.md
source: patches/helm/mcp/agent-tab-state-api.patch
source: patches/helm/tabs/preview-click-and-tab-names.patch
source: patches/helm/command/quickwins-command-bar-and-settings.patch
---

Memory Saver puts tabs you haven't looked at for a while to sleep, which frees their memory for the tabs and apps you're using. A sleeping tab loads again when you click it.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **Memory**, turn **Memory Saver** on or off.
4. With it on, pick how soon tabs sleep: **Moderate**, **Balanced (recommended)** or **Maximum**.

## Sleep a tab now

Right-click a tab or a pin and choose **Sleep tab**. It unloads at once, as if Memory Saver had put it to sleep, and stays where it is. Its icon dims, and the page loads again when you click it. In the command bar (<kbd>⌘E</kbd>), **Sleep this tab** does the same for the tab you're on, and the tab closing it would show comes to the front.

With several tabs selected, the item reads **Sleep tabs**. On the tab you're on, **Sleep other tabs** unloads every other tab instead.

## How long each choice waits

| Choice | A background tab sleeps after |
|---|---|
| Moderate | 2 hours |
| Balanced (recommended) | 1 hour |
| Maximum | 30 minutes |

## Good to know

- Tabs an AI agent is working in never go to sleep. See [[let-ai-agents-control-helm]].
- **Sleep tab** works even where Memory Saver wouldn't, on pinned tabs or a tab playing sound, because you asked. Anything you typed into a form on the page is lost, as when you reload it. It works whether Memory Saver is on or off.
- In Helm's own test, 30 tabs left alone for 70 minutes used 882 MB in Helm and 3,600 MB in Helium, which waits 4 hours. See [[how-helm-stays-fast]].
- Memory Saver leaves some tabs awake: the tab you're looking at, pinned tabs, tabs playing sound or picture-in-picture, tabs using your camera, microphone or screen, tabs where you've typed into a form, and sites you've allowed to send notifications.
- Time your Mac spends asleep doesn't count toward the wait.
- To keep a site awake for good, add it to [[keep-sites-active|Always keep these sites active]].
- If tabs reload when you go back to them, that's Memory Saver. See [[tabs-keep-reloading]].
- **⋮** > **More tools** > **Performance** opens this page too.
