---
title: Two-step keys
synonyms: two step shortcuts, key sequence, chord sequence, shortcut sequence, g then t, cmd k then cmd s, emacs style shortcut, vim style shortcut, leader key, multi key shortcut, keyboard chord
origin: helm
status: shipped
path: helm://settings/keyboard/shortcuts
menu: Settings > Keyboard & commands > Shortcuts > Add
default: None
helm: Chrome, Helium and Vivaldi have nothing like it.
pref: helium.helm.keys.bindings | dictionary | {} | Your single keys, two-step keys and double taps, by command id. A two-step key is its two keys with a space between, such as "KeyG KeyT" or "Meta+KeyK Meta+KeyS"
related: change-keyboard-shortcuts, single-key-shortcuts, double-tap-keys, site-keys
order: 6
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: chrome/browser/ui/views/helm/helm_keys.cc
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.ts
---

Run a command with two keys pressed one after the other, such as <kbd>G</kbd> then <kbd>T</kbd>, or <kbd>⌘K</kbd> then <kbd>⌘S</kbd>. That gives you far more keys than there are free shortcuts.

## Make one

1. Press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**.
2. Find the command and click **Add**.
3. Press the first key, then the second key within a second. The box shows both, such as **⌘K then ⌘S**.
4. Click **Save**.

If the first key has no <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd>, such as <kbd>G</kbd>, turn on **Single-key shortcuts** first. See [[single-key-shortcuts]].

## Use one

Press the first key. A small label near the top of the window shows it, such as **⌘K then…**. Press the second key within a second.

- If nothing comes within a second, the label goes and nothing happens.
- If you press a key that doesn't finish any two-step key, Helm forgets the first key and the second key works as usual.

## When the first key already does something

Say <kbd>⌘K</kbd> already runs a command and you add <kbd>⌘K</kbd> then <kbd>⌘S</kbd> to another. The **Add** dialog tells you, and offers:

- **Keep both**: <kbd>⌘K</kbd> then <kbd>⌘S</kbd> runs the new command. <kbd>⌘K</kbd> on its own runs its old command a second later, once no second key came.
- **Move it here**: <kbd>⌘K</kbd> on its own stops running the old command.

The same choice comes up the other way round, when you give a command a key that starts one of your two-step keys.

## Good to know

- Two-step keys work like single keys: only while a page has the focus and you aren't typing in it. In the address bar, a text field or the command bar, <kbd>⌘K</kbd> does what it always does.
- A protected key, such as <kbd>⌘W</kbd>, can't start a two-step key.
- An extension's key can't start one either, because extensions get their keys before Helm.
- A site in **Sites that get keys first** that gets the first key never starts a two-step key. See [[site-keys]].
