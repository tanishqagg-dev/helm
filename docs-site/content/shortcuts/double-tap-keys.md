---
title: Double-tap a modifier key
synonyms: double tap shift, double shift, double command, double option, double control, tap shift twice, double tap modifier, shift shift, jetbrains search everywhere, quick open with shift
origin: helm
status: shipped
path: helm://settings/keyboard/shortcuts
menu: Settings > Keyboard & commands > Shortcuts > Add
default: None
helm: Chrome, Helium and Vivaldi have nothing like it.
pref: helium.helm.keys.bindings | dictionary | {} | Your single keys, two-step keys and double taps, by command id. A double tap is "Double+Shift", "Double+Meta", "Double+Alt" or "Double+Control"
related: change-keyboard-shortcuts, two-step-keys, single-key-shortcuts, command-bar
order: 7
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: chrome/browser/ui/views/helm/helm_keys_mac.mm
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.ts
---

Run a command by tapping <kbd>⇧</kbd>, <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd> twice, quickly, on its own. For example, double <kbd>⇧</kbd> can open the command bar.

## Set one up

1. Press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**.
2. Find the command, such as **Command bar**, and click **Add**.
3. Tap the modifier key twice, quickly. The box shows **Double ⇧**.
4. Click **Save**.

No command has a double tap until you give it one.

## What counts as a double tap

- Each tap is shorter than 0.3 seconds, with no other key or click while the modifier is down.
- The second tap comes within 0.4 seconds of the first.
- You didn't type anything in the 0.35 seconds before the first tap.

So typing, holding <kbd>⇧</kbd> for capitals and holding <kbd>⌘</kbd> for a shortcut never count. The left and right keys count as the same key.

## Good to know

- Double taps work anywhere in a Helm window, the address bar and text fields included. That's safe because typing never makes a double tap.
- Each modifier can have one double tap. Giving it to a second command offers **Move it here**.
- While the **Add** dialog is open, double taps don't run anything, so you can record them.
