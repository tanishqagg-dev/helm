---
title: Single-key shortcuts
synonyms: single key shortcuts, one key shortcuts, shortcut without modifier, key without cmd, vim keys, j and k, slash shortcut, question mark shortcut, letter shortcut, plain key shortcut, unmodified key, vivaldi single key shortcuts
origin: helm
status: shipped
path: helm://settings/keyboard/shortcuts
menu: Settings > Keyboard & commands > Shortcuts > Single-key shortcuts
default: Off
helm: Like Vivaldi's single-key shortcuts. Chrome and Helium have nothing like it.
pref: helium.helm.keys.single_key | boolean | false | Single-key shortcuts, on or off
pref: helium.helm.keys.bindings | dictionary | {} | Your single keys, two-step keys and double taps, by command id, such as {"34014": ["KeyJ"]}
related: change-keyboard-shortcuts, two-step-keys, double-tap-keys, site-keys, keyboard-shortcuts
order: 5
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: chrome/browser/ui/views/helm/helm_keys.cc
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_service.cc
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.ts
---

Give a command a key with no <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd>, such as <kbd>J</kbd>, <kbd>/</kbd> or <kbd>?</kbd>. Helm only uses it while you're on a page and not typing, so your typing never runs a command.

## Turn it on

1. Press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**.
2. Turn on **Single-key shortcuts** near the top.

It's off until you turn it on. While it's off, any single keys you set stay on the page, crossed out, and do nothing.

## Give a command a single key

1. Find the command on the same page and click **Add**.
2. Press the key, such as <kbd>K</kbd>. <kbd>⇧</kbd> is allowed, so <kbd>?</kbd> works.
3. Click **Save**.

A single key can be a letter, a number or one of <kbd>`</kbd> <kbd>-</kbd> <kbd>=</kbd> <kbd>[</kbd> <kbd>]</kbd> <kbd>\</kbd> <kbd>;</kbd> <kbd>'</kbd> <kbd>,</kbd> <kbd>.</kbd> <kbd>/</kbd>. Space, return, tab and the arrow keys can't be single keys, because pages need them for scrolling and moving around.

## When a single key works

A single key runs its command only when all of these are true:

- A page has the focus. Not the address bar, the command bar, a menu or the sidebar.
- You aren't in a text field, a search box or any other place on the page that takes typing.
- The page didn't use the key itself. Helm waits until the page has had it. If a site such as Gmail uses <kbd>J</kbd>, the site wins.
- The site isn't in **Sites that get keys first** with **Single keys**. See [[site-keys]].

## Good to know

- A single key can also start a two-step key, such as <kbd>G</kbd> then <kbd>T</kbd>. See [[two-step-keys]].
- Single keys show in the command bar and in **Help** > **Keyboard Shortcuts** next to the command. See [[show-keyboard-shortcuts]].
- Export and import in **Shortcuts** include your single keys and this switch. See [[shortcut-sets]].
