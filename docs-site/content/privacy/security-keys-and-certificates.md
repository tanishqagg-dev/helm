---
title: Security keys and certificates
kind: task
synonyms: security key, YubiKey, FIDO key, hardware key, security key PIN, reset security key, fingerprint on security key, passkey on a key, manage certificates, certificate manager, SSL certificates, root certificate, client certificate, import certificate, trust a certificate
origin: chromium
status: shipped
path: helm://settings/securityKeys
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Manage security keys
default: -
related: always-use-secure-connections
order: 53
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:90
source: chrome/browser/resources/settings/privacy_page/security/security_keys_subpage.html
source: chrome/browser/resources/settings/route.ts:42
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:2981
---

Manages hardware security keys, such as a YubiKey, and the HTTPS certificates Helm trusts. Both live under **Security** on the Network and security page.

## Manage a security key

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Under **Security**, click **Manage security keys**.
5. Plug in your key, then pick what to do:
   - **Create a PIN** to protect the key with a PIN
   - **Sign-in data** to see and delete sign-in data stored on the key
   - **Fingerprints** to add or delete fingerprints saved on the key
   - **Reset your security key** to delete everything on it, including its PIN

## Manage certificates

1. On the **Network and security** page, under **Security**, click **Manage certificates**.
2. Helm's certificate manager opens in a new tab.

## Good to know

- Resetting a security key deletes all data on it, including its PIN. You can't undo it.
- **Manage security keys** is for the key itself. Signing in to a site with a key or passkey happens on that site.
