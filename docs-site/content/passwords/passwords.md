---
title: Saved passwords and passkeys
kind: reference
synonyms: password manager, passwords, save passwords, offer to save passwords, remember passwords, autofill passwords, fill in passwords, where are my passwords, saved logins, passkeys, save passkey, Google Password Manager, keychain, 1Password, Bitwarden, export passwords, Autofill and passwords
origin: helium
status: shipped
default: Off, and it can't be turned on
helm: Helm keeps Helium's choice. There is no built-in password manager to switch on.
pref: credentials_enable_service | boolean | false | always false: Helium forces it off through a policy
pref: credentials_enable_passkeys | boolean | true | Helium forces it to false through a policy
pref: credentials_enable_autosignin | boolean | false
related: addresses-and-payment-methods, import-data, install-extensions
order: 10
source: helium-chromium/patches/helium/core/disable-password-manager.patch
source: chrome/browser/policy/configuration_policy_handler_list_factory.cc:303
source: components/password_manager/core/browser/password_manager.cc:549
source: helium-chromium/patches/helium/settings/remove-autofill.patch
source: chrome/browser/resources/settings/settings_main/settings_main.html:33
source: chrome/browser/importer/importer_list.cc:257
source: components/extstore_fixups/chrome-webstore.js
---

Helm doesn't save, fill or sync passwords or passkeys. Helium switches the password manager off for good, and Settings has no **Autofill and passwords** page to turn it back on.

## Use a password manager extension

1. Open your password manager's page in the Chrome Web Store.
2. Click **Add to Helm**.
3. Sign in to the extension.

## Good to know

- AI agents connected through Helm's MCP server can sign in for you with logins you save in the macOS Keychain, and never see the password. See [[helm-mcp]].
- Helm never shows the "Save password?" bubble, and the setting behind it is locked off. Helium sets it through a built-in policy, so changing the preference has no effect.
- Importing from another browser skips passwords. The **Saved passwords** box never appears in the import dialog. See [[import-data]].
- Extensions install through Helm services. If **Proxy extension downloads and updates** is off, installing fails. See [[install-extensions]].
