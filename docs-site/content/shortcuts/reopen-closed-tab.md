---
title: Reopen a closed tab
kind: task
synonyms: undo close tab, reopen closed space, restore space, restore tab, restore closed tab, bring back a tab, closed tab by mistake, cmd shift t, command shift t, reopen window, restore window, reopen tab group, recently closed tabs
origin: chromium
status: shipped
related: keyboard-shortcuts, menu-bar, switch-tabs
order: 11
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:50
source: chrome/browser/ui/cocoa/main_menu_builder.mm:134
source: chrome/browser/ui/browser_tab_restorer.cc:115
source: chrome/browser/ui/browser_command_controller.cc:2874
source: chrome/browser/sessions/tab_restore_service_factory.cc:67
source: chrome/browser/ui/cocoa/history_menu_bridge.mm:64
source: chrome/browser/ui/cocoa/history_menu_bridge.mm:367
source: chrome/browser/app_controller_mac.mm:1804
source: patches/helm/memory/reopened-windows-load-few-tabs.patch
source: patches/helm/tabs/closed-spaces-reopen-whole.patch
---

Press ⌘⇧T to bring back the tab you closed last. Press it again to keep going back through what you closed.

## Steps

1. Press <kbd>⌘⇧T</kbd>, or choose **File** > **Reopen Closed Tab**.
2. Press it again to reopen the one you closed before that.

## Pick from a list

1. Click **History** in the menu bar.
2. Look under **Recently Closed**. It lists the last 10 things you closed.
3. Click a tab to reopen it.
4. A closed window shows as its number of tabs, such as **3 Tabs**, and a closed group shows its name and number of tabs. Point to one, then click **Restore Window** or **Restore Group** to bring all of it back, or click a single tab in the list.

## Good to know

- <kbd>⌘⇧T</kbd> reopens whatever you closed most recently. If that was a whole window or a tab group, the whole window or group comes back.
- With [[spaces|Spaces]] on, a closed space comes back whole, as the space it was, and Helm switches to it.
- A tab group that held a Settings tab comes back without it when Spaces is off: Settings reopens in its own window.
- It works even after you've closed every window.
- A reopened window loads only 2 or 3 of its tabs in the background. The others show their title and icon, and load when you click them.
- It doesn't work in Incognito windows. Helm keeps no list of closed Incognito tabs, so **Reopen Closed Tab** is greyed out there.
- To use different keys, change **Reopen closed tab** in [[change-keyboard-shortcuts|Settings > Keyboard & commands > Shortcuts]].
