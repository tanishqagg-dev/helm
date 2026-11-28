---
title: Interface density
synonyms: spacious, spacious mode, bigger buttons, bigger tabs, larger interface, larger toolbar, UI size, make Helm bigger, roomier, touch friendly, padding, spacing, UI density
origin: helium
status: shipped
path: helm://settings/accessibility
menu: Settings > Accessibility > Interface density
default: Default
pref: helium.browser.ui_density | integer | 0 | 0 = Default, 1 = Spacious | local
related: accessibility
order: 70
source: chrome/browser/resources/settings/a11y_page/a11y_page.html.ts:49
source: chrome/browser/resources/settings/a11y_page/a11y_page.ts:190
source: chrome/browser/ui/layout_constants.h:380
source: chrome/common/pref_names.h:840
source: chrome/browser/ui/browser_ui_prefs.cc:99
---

**Spacious** gives Helm's tabs, toolbar and buttons more room, which makes them easier to see and hit. The change applies after you relaunch Helm.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Accessibility** in the sidebar.
3. Next to **Interface density**, pick **Spacious**. Pick **Default** to go back.
4. In the message that appears, click **Relaunch**.

## Good to know

- The setting covers every profile, because it's stored for Helm as a whole.
- Page text size is separate. Use <kbd>⌘+</kbd> and <kbd>⌘-</kbd> to zoom a page.
