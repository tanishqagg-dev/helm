# Code changes the docs need

Things found while writing the docs that need a change outside `docs-site/`.
Each item names the file and what's wrong. The docs describe today's
behaviour and will be updated when these land.

## Helm Core and setup

1. **Setup's feature switches do nothing.** `helium.helm.features.autoclean`,
   `helium.helm.features.auto_pip` and `helium.helm.features.command_bar` are
   registered (`patches/helm/core/helm-prefs-and-sidebar-default.patch`) and set
   by onboarding, but nothing reads them: auto picture-in-picture and the command
   bar stay on whatever the user picks. Auto-clean no longer runs at all since
   e8c4de3 (Helm Core injects no `clean.js`), so setup's auto-clean switch offers
   a feature that's gone. Either wire them up or drop
   them from setup. Same for `helium.helm.look.ntp_glow` (the native new tab page
   doesn't read it) and `helium.helm.look.vertical_tabs` (setup writes
   `helium.browser.layout` for the layout).
2. **⌘E and ⌘J can't be rebound.** ⌘E (`IDC_HELM_COMMAND_BAR`) is hidden from
   the keyboard shortcuts page on purpose (`browser_shortcut_metadata.cc`, "isn't
   listed or rebindable yet"). ⌘J belongs to Helm Core, a hidden component
   extension, so `extensions/browser/ui_util.cc` (`ShouldDisplayInExtensionSettings`)
   keeps it off helm://extensions/shortcuts. Helium makes an exception for uBlock
   there; Helm Core could get the same.
2a. **Old hidden-item rules can't be removed.** Rules saved by Helm Core's old
   picker (`hide:<origin>` in its storage) still apply through the prehide
   script, but the command bar actions that showed or forgot them went with the
   popup. New hiding goes through uBlock, whose rules live in **My filters**.
3. **Password filling for the agent panel isn't built.** After **Allow once** or
   **Always**, nothing types the password (Helm Core README, "Agent protocol").
   The docs say so.

## Menus and shortcuts

4. **Duplicate menu item.** **Tabs** > **Add Tab to New Split View** appears
   twice, both with ⌘⌥N: `chrome/browser/ui/cocoa/main_menu_builder.mm:515`
   (Helium's `keyboard-shortcuts.patch`) and `:555` (Chromium).
5. **Dead shortcut.** `chrome/browser/ui/cocoa/accelerators_cocoa.mm:109` still
   binds ⌘⇧/ to Help, but Helium removed the Help item. It still blocks ⌘⇧/ on the
   keyboard shortcuts page ("managed by macOS").
6. **⌘E and ⌘J can be taken without warning.** Giving ⌘J (or ⌘E, while it's an
   extension command) to another extension at helm://extensions/shortcuts takes
   it from the hidden Helm Core silently (`chrome/browser/extensions/api/commands/command_service.cc:243-253`).
   Extension shortcuts are checked before browser shortcuts, so this still
   matters after ⌘E goes native.
7. **Stale comment.** `chrome/browser/extensions/component_loader.cc:667` (from
   `patches/helm/core/helm-core-component.patch`) says the command bar is Cmd+K.
8. **Setting label.** `chrome/app/settings_strings.grdp:335` says "with Ctrl+Tab",
   which isn't Mac wording, and the setting changes all eight next and previous
   tab keys, not only ⌃Tab.
9. **Shortcut names.** `browser_shortcut_metadata.cc` lists the zoom commands as
   "Larger", "Smaller" and "Normal", and lists "Next tab" and "Previous tab"
   twice each.

## Settings that still point at Google or Helium

10. **"Get image descriptions from Google"** is still a live toggle
    (`chrome/browser/resources/settings/a11y_page/a11y_page.html.ts:94`). It shows
    only while a screen reader runs, says images go to Google, and probably fails
    without API keys. Hide it. The docs leave it out.
11. **Reset settings dialog.** "Help make Helm better by reporting the current
    settings" (`reset_profile_dialog.html.ts:36`) reports to nobody, and its
    Learn more link is `support.google.com/chrome?p=ui_reset_settings`
    (`chrome/common/url_constants.h:494`).
12. **"Helm services" are Helium's servers.** Bangs, the extension proxy,
    filter-list updates and spellcheck all go to `services.helium.imput.net`
    (`components/helium_services/`). Updates and bangs also wait on
    `helium.services.user_consented`. The docs call them Helium services and say
    where they go (`privacy/helium-services`).
13. **Hard-coded English** "Suggestions URL with %s in place of query" in
    `search_engine_edit_dialog.html.ts:50`. Same for Helm's own "Compact sidebar"
    toggle label in `appearance_layout_page.html.ts` (from
    `patches/helm/look/compact-sidebar.patch`), which skips the string files.
14. **Comment says "Update Helium"** at `chrome/browser/mac/sparkle_glue.mm:56`
    (the visible string is right).

## Passwords

15. **Helm can't save passwords.** Helium forces the password manager off
    (`DisabledPasswordManagerPolicyHandler`,
    `configuration_policy_handler_list_factory.cc:303`) and importers drop
    passwords and autofill data (`importer_list.cc:257`). The agent panel's
    sign-in approvals assume saved passwords, so they need a password store
    first. `helm://password-manager` is still registered
    (`chrome_web_ui_configs.cc:401`); whether its CSV import works is untested.

## Make Helm yours

16. ~~**Corners don't change anything yet.**~~ Fixed in d7c1981: `corner-style.patch`
    reads `helm.ui.corner_style` at startup.
17. **One pref, two meanings.** In `onboarding/CONTRACT.md` (lines 57, 86-88)
    `helium.helm.look.compact` means "compact toolbars" alongside layout 1
    (Compact), but `helium_layout_state_controller.cc` reads it as the Vertical
    layout's compact sidebar. Someone who picks compact top tabs in setup and
    later switches to Vertical gets the compact sidebar without asking.
18. **Hard-coded English and mixed words.** `helm_look_page.html.ts` and
    `helm_look_page.ts:92-95` skip the string files. Its Mode row says "System"
    where the Customize side panel says "Device" for the same choice, and it
    spells "colour" while Chromium's strings say "color".
19. **Performance wording.** The same sleeping tabs are "hibernated" in one
    setting and "inactive" in another. The theme panel's reset button reuses the
    toolbar's "Reset to Default" string
    (`IDS_NTP_CUSTOMIZE_TOOLBAR_RESET_TO_DEFAULT_BUTTON_LABEL`). Extended
    preloading still promises to go "through Google servers"; check that the
    proxy works at all.
20. **"Show scroll buttons when tabs don't fit"** is in the layout template but
    only renders with `kTabStripUnification`, which is off.

## Privacy

21. **Crash reporting offers sending with no server.** Settings offers **Ask
    after a crash** and **Send automatically**, and the crash dialog offers
    **Send Report** (`helium_crash_dialog_controller.cc:121`), but the upload URL
    is empty (`components/crash/core/app/crash_reporter_client.cc:156-158`). Hide
    those options or add a server.
22. **Google wording on On-device site data.** The delete-on-close option says
    "except your Google Account if you're signed in to Helm"
    (`chrome/app/settings_chromium_strings.grdp:155-156`, chosen at
    `settings_localized_strings_provider.cc:4462-4463`).
23. **Possible Chromium logo.** The Helm services row uses
    `start-icon="cr:chrome-product"` (`privacy_page/privacy_page.html:48`).
24. **Privacy guide is reachable by URL.** `helm://settings/privacy/guide`
    exists (`route.ts:33`, `showPrivacyGuide` is true) though nothing links to
    it, and its steps are about Google services.
25. **Helium's legal voice.** The custom services server warning ends "We are
    not responsible for any damages…"
    (`IDS_SETTINGS_HELIUM_SERVICES_OVERRIDE_DESCRIPTION_WARNING`). Optional.
26. **Push server.** `components/helium_services/helium_services_helpers.h:21`
    points web push at `wss://push.helium.computer/`.

## MCP server

27. **`helm_look` describes density wrongly.** `mcp/src/tools/data.ts` says
    "UI density: 0 default, 1 compact, 2 most compact" and accepts 0 to 2, but
    `helium.browser.ui_density` is `HeliumUiDensity`: 0 Default, 1 Spacious
    (`chrome/browser/ui/layout_constants.h:381`). Setting 2 is out of range.
28. **Allowlist gaps for agents.** The MCP `prefs` tool only reaches prefs on
    Settings' allowlist. Among documented ones it can't set: `helium.crash_reporting.mode`
    (Helium's own handler), `helium.browser.custom_accelerators`,
    `omnibox.prevent_url_elisions` (Always Show Full URLs) and Helm's own
    `helium.helm.ai.client` and `helium.helm.features.*`. Add the Helm ones to
    `prefs_util.cc` if agents should change them.
