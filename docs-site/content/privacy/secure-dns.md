---
title: Secure DNS (DNS over HTTPS)
synonyms: DNS over HTTPS, DoH, encrypted DNS, private DNS, change DNS, custom DNS, DNS provider, DNS server, DNS resolver, Cloudflare DNS, 1.1.1.1, 1.1.1.3, Google DNS, 8.8.8.8, Quad9, 9.9.9.9, NextDNS, family filter DNS, block malware DNS, turn off secure DNS, mullvad dns, adguard dns, dns leak
origin: chromium
status: shipped
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Use secure DNS
default: On, with OS default (when available)
helm: Helium changed the provider list. Every Mac sees Cloudflare, Cloudflare Family, Cloudflare Security, Google, NextDNS and Quad9, in a fixed order. Chrome shuffles its list.
pref: dns_over_https.mode | string | "automatic" | "off" = plain DNS, "automatic" = secure DNS when your current provider supports it, "secure" = always use the provider you picked | local
pref: dns_over_https.templates | string | "" | The DNS-over-HTTPS address of the provider you picked | local
related: always-use-secure-connections
order: 50
source: chrome/browser/resources/settings/privacy_page/security/secure_dns.html
source: chrome/browser/resources/settings/privacy_page/security/secure_dns.ts:155
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:56
source: chrome/browser/net/default_dns_over_https_config_source.cc:30
source: net/dns/public/doh_provider_entry.cc
source: helium-chromium/patches/helium/core/network/dns-providers.patch
---

Looks up site addresses over an encrypted connection, so people who can see your network traffic have a harder time telling which sites you visit. It's on by default and uses your current DNS provider when that provider supports it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Turn on **Use secure DNS**.
5. Open the **Select DNS provider** menu and pick one:
   - **OS default (when available)**
   - **Add custom DNS service provider**
   - **Cloudflare (1.1.1.1)**
   - **Cloudflare Family (1.1.1.3)**
   - **Cloudflare Security (1.1.1.2)**
   - **Google (8.8.8.8)**
   - **NextDNS**
   - **Quad9 (9.9.9.9)**
6. For a custom provider, type its DNS-over-HTTPS address, such as `https://dns.example/dns-query`.

To turn it off, switch **Use secure DNS** off.

## Good to know

- **OS default (when available)** keeps the DNS server your Mac or network gives you and encrypts lookups only if that server supports it.
- Picking a named or custom provider makes Helm always use it, whatever your network says.
- A link to the provider's privacy policy appears under the menu when you pick one.
- A few providers only appear in their own countries: CZ.NIC ODVR in Czechia, DNS.SB in Estonia and Germany, IIJ in Japan.
- On a managed Mac the setting may be locked and say "This setting is disabled on managed browsers".
