# Code changes the docs need

Things found while writing the docs that need a change outside `docs-site/`.
Each item names the file and what's wrong. The docs describe today's
behaviour and will be updated when these land.

## Helm Core and setup

1. ~~**Setup's feature switches do nothing.**~~ Fixed in e2d6b72 and df6eab4
   (setup no longer offers the auto-clean switch).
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

4. ~~**Duplicate menu item.**~~ Fixed in b128bfe.
5. ~~**Dead shortcut.**~~ Fixed in b128bfe.
6. **⌘E and ⌘J can be taken without warning.** Giving ⌘J (or ⌘E, while it's an
   extension command) to another extension at helm://extensions/shortcuts takes
   it from the hidden Helm Core silently (`chrome/browser/extensions/api/commands/command_service.cc:243-253`).
   Extension shortcuts are checked before browser shortcuts, so this still
   matters after ⌘E goes native.
7. ~~**Stale comment.**~~ Fixed in b128bfe.
8. **Setting label.** `chrome/app/settings_strings.grdp:335` says "with Ctrl+Tab",
   which isn't Mac wording, and the setting changes all eight next and previous
   tab keys, not only ⌃Tab.
9. **Shortcut names.** `browser_shortcut_metadata.cc` lists the zoom commands as
   "Larger", "Smaller" and "Normal", and lists "Next tab" and "Previous tab"
   twice each.

29. ~~**Two names for one layout.**~~ Fixed in 3e5e2a4.
30. ~~**Command bar layout rows.**~~ Fixed in f8669d1.
31. **No way to hide the Collapse Tabs button.** The toolbar editor (7a1915b)
    has no item for it and Settings has no switch, so
    `helium.browser.show_vertical_tabs_collapse_button` is reachable only
    through the pref (or an agent). Presets carry it
    (`experience-preset-format.patch`).

## Settings that still point at Google or Helium

10. ~~**"Get image descriptions from Google"**~~ Fixed in b128bfe.
11. ~~**Reset settings dialog.**~~ Fixed in b128bfe.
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
17. ~~**One pref, two meanings.**~~ Fixed in df6eab4: setup's compact switch writes
    `helium.helm.look.compact` only with vertical tabs.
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

21. ~~**Crash reporting offers sending with no server.**~~ Fixed in b128bfe.
22. ~~**Google wording on On-device site data.**~~ Fixed in b128bfe.
23. ~~**Possible Chromium logo.**~~ Fixed in b128bfe.
24. ~~**Privacy guide is reachable by URL.**~~ Fixed in b128bfe.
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
28. ~~**Allowlist gaps for agents.**~~ Fixed in b128bfe.
