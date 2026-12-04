---
title: Mouse buttons and trackpad swipes
kind: feature
synonyms: mouse buttons, middle click, middle button, button 3, button 4, button 5, back button, forward button, side buttons, remap mouse buttons, cmd middle click, shift middle click, trackpad, swipe, two finger swipe, three finger swipe, swipe between pages, swipe to switch tabs, swipe to switch spaces, sidebar swipe, turn off swipe back
origin: helm
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Mouse & trackpad
default: Buttons do what they always did. Two-finger swipes go back and forward on the page and switch Space on the sidebar.
helm: Chrome and Helium can't change any of these.
pref: helium.helm.input.buttons | dictionary | {} | A command id for "middle", "cmd_middle", "shift_middle", "back" or "forward". A button with no entry does what it always did.
pref: helium.helm.input.swipe.page | string | history | Two-finger swipes on the page: "history" (back and forward), "tabs", "spaces" or "off".
pref: helium.helm.input.swipe.sidebar | string | spaces | Two-finger swipes on the sidebar: "spaces", "tabs" or "off".
pref: helium.helm.input.swipe.three | string | history | Three-finger swipes anywhere in the window: "history", "tabs", "spaces" or "off".
related: mouse-gestures, spaces, switch-tabs, command-chains
order: 6
source: chrome/browser/renderer_host/helm_mouse_input_mac.mm
source: chrome/browser/renderer_host/chrome_render_widget_host_view_mac_delegate.mm
source: chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_focus_swipe_controller.cc
source: chrome/browser/resources/settings/appearance_page/helm_gestures_card.ts
source: patches/helm/input/mouse-gestures.patch
source: patches/helm/input/input-prefs.patch
source: patches/helm/input/sidebar-swipe-choice.patch
source: patches/helm/input/mouse-and-trackpad-settings.patch
---

Choose what the middle, back and forward mouse buttons do over a page, and what sideways trackpad swipes do on the page and on the sidebar. Each button can run any command, chain or preset.

## Mouse buttons

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands**.
2. Under **Mouse & trackpad**, find **Mouse buttons**.
3. Pick a command for any of these:
   - **Middle button** (button 3). On a link it opens a new tab.
   - **⌘ and middle button**.
   - **⇧ and middle button**.
   - **Back button** (button 4). Goes back.
   - **Forward button** (button 5). Goes forward.

**Default** keeps what the button does now. The commands run when you let go of the button, over a page in a tab. Over the sidebar and the toolbar the buttons work as before.

## Trackpad swipes

Under **Trackpad swipes**:

| Swipe | Choices | Starts as |
|---|---|---|
| **Two fingers on the page** | **Back and forward**, **Switch tab**, **Switch Space**, **Nothing** | Back and forward |
| **Two fingers on the sidebar** | **Switch Space**, **Switch tab**, **Nothing** | Switch Space |
| **Three fingers** | **Back and forward**, **Switch tab**, **Switch Space**, **Nothing** | Back and forward |

- On the page, a swipe only counts once the page can't scroll further that way, as with back and forward today. Swiping right goes to the previous tab or Space, left to the next.
- On the sidebar, **Switch Space** moves between [[spaces]]. With Spaces off, it moves between focused tab groups instead.
- **Switch Space** on the page does nothing while Spaces are off.

## macOS decides which swipes reach Helm

Helm only gets the swipes macOS passes on. Check **System Settings** > **Trackpad** > **More Gestures** > **Swipe between pages**:

- **Scroll left or right with two fingers** (the usual setting): two-finger swipes reach Helm. Three-finger swipes don't.
- **Swipe with three fingers**, or **Swipe with two or three fingers**: three-finger swipes reach Helm too.
- **Off**: two-finger swipes on the page do nothing in Helm, whatever you pick here.

If macOS uses three fingers for something else, such as **Swipe between full-screen applications**, it keeps those swipes, and **Three fingers** in Helm does nothing.

## Good to know

- A Magic Mouse swipe on the page counts as a two-finger swipe.
- Up and down swipes always scroll.
- [[mouse-gestures]] are on the same card.
